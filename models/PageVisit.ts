import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IPageVisit extends Document {
  path: string;
  referrer: string;
  userAgent: string;
  ipAddress: string;
  userId?: mongoose.Types.ObjectId;
  timestamp: Date;
  sessionId: string;
  domainName: string;
}

const PageVisitSchema = new Schema<IPageVisit>({
  path: {
    type: String,
    required: true,
    trim: true,
  },
  referrer: {
    type: String,
    default: '',
    trim: true,
  },
  userAgent: {
    type: String,
    default: '',
    trim: true,
  },
  ipAddress: {
    type: String,
    default: '',
    trim: true,
  },
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
  },
  timestamp: {
    type: Date,
    default: Date.now,
    required: true,
  },
  sessionId: {
    type: String,
    required: true,
    trim: true,
  },
  domainName: {
    type: String,
    default: 'certcop.freshbeats.ai',
    trim: true,
  },
});

// Create indexes for better performance
PageVisitSchema.index({ timestamp: -1 });
PageVisitSchema.index({ userId: 1, timestamp: -1 });
PageVisitSchema.index({ sessionId: 1, timestamp: -1 });
PageVisitSchema.index({ path: 1, timestamp: -1 });
PageVisitSchema.index({ domainName: 1, timestamp: -1 });

// Static method to get hourly counts
PageVisitSchema.statics.getHourlyVisits = async function(hours = 1, domain = 'certcop.freshbeats.ai') {
  const hourAgo = new Date();
  hourAgo.setHours(hourAgo.getHours() - hours);
  
  return this.countDocuments({
    timestamp: { $gte: hourAgo },
    domainName: domain
  });
};

// Static method to get visits by timeframe with counts by minute
PageVisitSchema.statics.getVisitsByMinute = async function(hours = 1, domain = 'certcop.freshbeats.ai') {
  const hourAgo = new Date();
  hourAgo.setHours(hourAgo.getHours() - hours);
  
  return this.aggregate([
    {
      $match: {
        timestamp: { $gte: hourAgo },
        domainName: domain
      }
    },
    {
      $group: {
        _id: {
          year: { $year: "$timestamp" },
          month: { $month: "$timestamp" },
          day: { $dayOfMonth: "$timestamp" },
          hour: { $hour: "$timestamp" },
          minute: { $minute: "$timestamp" }
        },
        count: { $sum: 1 }
      }
    },
    {
      $sort: { 
        "_id.year": 1, 
        "_id.month": 1, 
        "_id.day": 1, 
        "_id.hour": 1, 
        "_id.minute": 1 
      }
    },
    {
      $project: {
        _id: 0,
        timestamp: {
          $dateFromParts: {
            year: "$_id.year",
            month: "$_id.month",
            day: "$_id.day",
            hour: "$_id.hour",
            minute: "$_id.minute"
          }
        },
        count: 1
      }
    }
  ]);
};

// Static method to get unique visitor count
PageVisitSchema.statics.getUniqueVisitors = async function(hours = 1, domain = 'certcop.freshbeats.ai') {
  const hourAgo = new Date();
  hourAgo.setHours(hourAgo.getHours() - hours);
  
  return this.aggregate([
    {
      $match: {
        timestamp: { $gte: hourAgo },
        domainName: domain
      }
    },
    {
      $group: {
        _id: "$sessionId"
      }
    },
    {
      $count: "uniqueVisitors"
    }
  ]);
};

// Interface for the model with static methods
interface IPageVisitModel extends Model<IPageVisit> {
  getHourlyVisits(hours?: number, domain?: string): Promise<number>;
  getVisitsByMinute(hours?: number, domain?: string): Promise<Array<{timestamp: Date, count: number}>>;
  getUniqueVisitors(hours?: number, domain?: string): Promise<Array<{uniqueVisitors: number}>>;
}

// Prevent mongoose from creating a new model if it already exists
const PageVisit = (mongoose.models?.PageVisit as IPageVisitModel) || 
  mongoose.model<IPageVisit, IPageVisitModel>('PageVisit', PageVisitSchema);

export default PageVisit;