import { Injectable, Logger } from '@nestjs/common';
import puppeteer, { Browser, PDFOptions } from 'puppeteer';
import fs from 'fs';
import ejs from 'ejs';
import path from 'path';
import { S3Service } from '../utils/s3.util';
import { CompanyAddress, ReportType } from '../enums';

@Injectable()
export class PdfService {
  private readonly logger = new Logger(PdfService.name);

  constructor(private readonly s3Service: S3Service) { }

  async getBrowser(): Promise<Browser> {
    if (process.env.NODE_ENV === 'production' || process.env.NODE_ENV === 'staging') {
      // Remote chromium (server)
      return await puppeteer.connect({
        browserWSEndpoint: process.env.CHROMIUM_WS || 'ws://chromium-server:3000',
      });
    } else {
      // Local chromium
      return await puppeteer.launch({
        headless: true, // optional, good default for local
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });
    }
  }



  public generatePdf(
    data: any,
  ): Promise<{ reportUrlKey: string; reportUrl: string } | null> {
    return new Promise(async (resolve, reject) => {
      let responseObj = { reportUrlKey: '', reportUrl: '' };
      try {
        const {
          reportType,
          companyDetail,
          teamDetail,
          assessmentDetail,
          categoryData,
          wellnessMatrixData,
          highLowData,
          coBrandingData,
          relationshipBarGraphData,
          sharedAssessmentDetail, // for 360 degree assessment
        } = data;

        this.logger.log(`Starting PDF generation for reportType: ${reportType}`);

        const browser = await this.getBrowser();
      
        this.logger.log('Connected to Chromium server');

        const page = await browser.newPage();
        this.logger.log('New page created with timeouts set');

        // Pick template
        let ejsFilePath: string | undefined;
        if (reportType === ReportType.INDIVIDUAL) {
          ejsFilePath = 'libs/common/src/report/templates/report.ejs';
        } else if (
          reportType === ReportType.GROUP ||
          reportType === ReportType.GROUP_MANUAL
        ) {
          ejsFilePath = 'libs/common/src/report/templates/groupReport.ejs';
        }
        else if(
          reportType === ReportType.SHARED_360_DEGREE
        ){
          ejsFilePath = 'libs/common/src/report/templates/shared360Degree.ejs';
        }
       
        if (!ejsFilePath) {
          this.logger.error('No template file path resolved');
          return resolve(responseObj);
        }

        const templatePath = path.join(process.cwd(), ejsFilePath);
        if (
          !fs.existsSync(templatePath) ||
          fs.lstatSync(templatePath).isDirectory()
        ) {
          this.logger.error(`Template path invalid: ${templatePath}`);
          return resolve(responseObj);
        }

        this.logger.log(`Using template: ${templatePath}`);

        const htmlContent = fs.readFileSync(templatePath, 'utf8');
        const renderedHtml = ejs.render(htmlContent, {
          companyDetail,
          teamDetail,
          assessmentDetail,
          wellnessMatrixData,
          categoryData,
          highLowData,
          coBrandingData,
          relationshipBarGraphData,
          data: categoryData, // for individual user report
          companyAddress: CompanyAddress,
          mediaUrl: process.env.MEDIA_URL,
          sharedAssessmentDetail,
          respondentSummary: sharedAssessmentDetail?.respondentSummary
        });

        // Load HTML
        await page.setContent(renderedHtml, { waitUntil: 'networkidle0' });
    
        // Generate PDF
        let pdfData: Uint8Array;
        
        if (reportType === ReportType.SHARED_360_DEGREE) {
          // Special configuration for 360 degree reports with hidden footer on first page
          await page.evaluateHandle('document.fonts.ready');
          await page.waitForFunction('document.readyState === "complete"');
          // Add JavaScript to handle first page footer visibility and fix blank pages
          await page.evaluate(() => {
            // Add class to body for first page detection
            const style = document.createElement('style');
            style.textContent = `
              @media print {
                /* First page specific styles */
                @page :first {
                  margin-bottom: 0px !important;
                }
                
                /* Other pages */
                @page :not(:first) {
                  margin-bottom: 40px !important;
                }
                
                /* Fix blank page issues */
                .page:last-child {
                  page-break-after: avoid !important;
                  page-break-inside: avoid !important;
                }
                
                /* Prevent unnecessary page breaks */
                .page {
                  page-break-inside: avoid;
                  min-height: auto !important;
                }
                
                /* Remove unnecessary blank pages by fixing page breaks */
                .page:not(:last-child) {
                  page-break-after: always;
                }
                
                /* Ensure last page content stays together */
                .page:last-of-type {
                  page-break-after: avoid !important;
                  break-inside: avoid !important;
                }
                
                /* Keep thank you page content together - target specific elements */
                div[style*="min-height: calc(100vh - 130px)"],
                div[style*="min-height: calc(100vh - 180px)"],
                div[style*="justify-content: center"] {
                  page-break-inside: avoid !important;
                  break-inside: avoid !important;
                }
                
                /* Prevent last page from splitting */
                .page:last-child > div,
                .page:last-child div[style*="position: relative"] {
                  page-break-inside: avoid !important;
                }
              }
            `;
            document.head.appendChild(style);
          });
          pdfData = await page.pdf({
            format: 'Letter',
            printBackground: true,
            displayHeaderFooter: true,
            headerTemplate: '<div></div>',
            footerTemplate: `
              <div class="footerService" style="
                width: 100%;
                padding: 0 30px;
                color: #60605eff;
                font-size: 11px;
                font-style: italic;
                display: flex;
                justify-content: space-between;
                align-items: center;
                height: 20px;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              ">
                <div>Copyright ©2025, HAPPY WHOLE HUMAN. All rights reserved.</div>
                <div>Page <span class="pageNumber"></span></div>
              </div>
            `,
            margin: {
              top: '0px',
              right: '0px', 
              bottom: '40px',
              left: '0px'
            }
          });
        } 
        else {
          // Standard PDF generation for other report types
          pdfData = await page.pdf({
            format: 'Letter',
            printBackground: true,
          });
        }
        const pdfBuffer = Buffer.from(pdfData);
        this.logger.log(`PDF generated. Size: ${pdfBuffer.length} bytes`);
        // fs.writeFileSync('./ouptut360.pdf',pdfBuffer)
        await browser.close();
        this.logger.log('Browser closed');

        // Create filename
        const dateUnix = Date.now();
        let fileName = '';
        if (reportType === ReportType.INDIVIDUAL) {
          const firstName = assessmentDetail?.firstName || 'FirstName';
          const lastName = assessmentDetail?.lastName || '';
          const assessmentName =
            assessmentDetail?.assessmentName?.en || 'Assessment';
          fileName = `${firstName}_${lastName}_${assessmentName}_${dateUnix}.pdf`.replace(
            /\s+/g,
            '_',
          );
        } else if (reportType === ReportType.GROUP) {
          const teamName = teamDetail?.teamName || 'Team';
          const assessmentName =
            assessmentDetail?.assessmentName?.en || 'Assessment';
          fileName = `${teamName}_${assessmentName}_${dateUnix}.pdf`.replace(
            /\s+/g,
            '_',
          );
        } else if (reportType === ReportType.SHARED_360_DEGREE) {
          const firstName = sharedAssessmentDetail?.senderDetail?.firstName || 'User';
          const lastName  = sharedAssessmentDetail?.senderDetail?.lastName || '';
          const assessmentName =
            sharedAssessmentDetail?.assessmentDetail?.assessmentName?.en || '360_Degree_Assessment';
          fileName = `${firstName}_${lastName}_${assessmentName}_${dateUnix}.pdf`.replace(
            /\s+/g,
            '_',
          );
        }

        this.logger.log(`Uploading PDF to S3 with filename: ${fileName}`);

        const key = await this.s3Service.uploadPdfBuffer(
          Buffer.from(pdfBuffer),
          fileName,
        );

        if (key) {
          responseObj.reportUrlKey = key;
          if (
            reportType === ReportType.INDIVIDUAL ||
            reportType === ReportType.GROUP_MANUAL ||
            reportType === ReportType.SHARED_360_DEGREE
          ) {
            responseObj.reportUrl = await this.s3Service.getPresignedUrl(key);
          }
          this.logger.log(`Upload successful. Key: ${key}`);
        }

        return resolve(responseObj);
      } catch (err) {
        this.logger.error('Error during PDF generation', err.stack);
        return reject(err);
      }
    });
  }
}

