export enum AssessmentStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
}

export const allowedScores = [0,1,2,3,4,5,6,7,20,40,60,80,100];

export enum UserAssessmentStatus {
  INPROGRESS = 'inprogress',
  EXPIRED = 'expired',
  COMPLETED = 'completed',
  INITIATED ='initiated' // invited invitation send
}

export enum BuyAssessmentEnums {
  SUCCESS = 'succeeded',
  FREE = 'free',
}

export const  RelationshipBalanceGraphDimensons = [
  'Balanced Self Focus',
  'Positive Self-Focus',
  'Caring for Others',
  'Balanced Other Focus',
  ]
