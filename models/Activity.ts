import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IActivity extends Document {
  type: string;
  message: string;
  description: string;
  relatedTo?: mongoose.Types.ObjectId;
  relatedModel?: string;
  userId: mongoose.Types.ObjectId;
  organizationId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ActivitySchema = new Schema<IActivity>({
  type: {
    type: String,
    required: [true, 'Activity type is required'],
    enum: ['certificate_added', 'certificate_updated', 'certificate_expired', 'certificate_expiring', 
           'certificate_deleted', 'scan_completed', 'agent_deployed', 'agent_updated', 'agent_removed',
           'user_login', 'user_added', 'user_updated', 'user_removed', 'system_event', 'email_message'],
    trim: true,
  },
  message: {
    type: String,
    required: [true, 'Activity message is required'],
    trim: true,
  },
  description: {
    type: String,
    trim: true,
  },
  relatedTo: {
    type: Schema.Types.ObjectId,
    refPath: 'relatedModel',
  },
  relatedModel: {
    type: String,
    enum: ['Certificate', 'User', 'Agent', 'AppSetting'],
  },
  metadata: {
    type: Map,
    of: String,
    default: new Map(),
  },
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: false,
  },
  organizationId: {
    type: Schema.Types.ObjectId,
    ref: 'Organization',
  },
}, {
  timestamps: true,
});

// Create indexes for better performance
ActivitySchema.index({ userId: 1, createdAt: -1 });
ActivitySchema.index({ organizationId: 1, createdAt: -1 });
ActivitySchema.index({ type: 1 });
ActivitySchema.index({ createdAt: -1 });

// Prevent mongoose from creating a new model if it already exists
const Activity = mongoose.models.Activity as Model<IActivity> || 
  mongoose.model<IActivity>('Activity', ActivitySchema);

export default Activity;