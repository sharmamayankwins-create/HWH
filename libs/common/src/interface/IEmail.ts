export default interface IEmailRequest {
    LINK?: string;
    toAddress?: string;
    From?: string;
    To?: string | string[];
    CC?: string | string[];
    userFullName?: string;
    OTP?: number;
    attachments?: object[];
    HtmlBody?: string;
    Subject?: string;
    token?: string;
    message?: string;
}
  
export interface ISendEmailParams {
    template: string;
    Subject: string;
    toAddress: string;
    context: Record<string, unknown>;
    ccAddress?: string;
    attachments?: object[];
}