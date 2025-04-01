import mongoose, { Schema, Document, Model } from 'mongoose';
import crypto from 'crypto';

export interface IAgent extends Document {
  name: string;
  apiKey: string;
  status: string;
  lastSeen: Date;
  version: string;
  os: string;
  hostname: string;
  ipAddress: string;
  discoveryEnabled: boolean;
  discoveryPaths: string[];
  monitoringEnabled: boolean;
  userId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const AgentSchema = new Schema<IAgent>({
  name: {
    type: String,
    required: [true, 'Agent name is required'],
    trim: true,
  },
  apiKey: {
    type: String,
    required: [true, 'API key is required'],
    unique: true,
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'pending', 'error'],
    default: 'pending',
  },
  lastSeen: {
    type: Date,
    default: Date.now,
  },
  version: {
    type: String,
    trim: true,
  },
  os: {
    type: String,
    trim: true,
  },
  hostname: {
    type: String,
    trim: true,
  },
  ipAddress: {
    type: String,
    trim: true,
  },
  discoveryEnabled: {
    type: Boolean,
    default: true,
  },
  discoveryPaths: [{
    type: String,
    trim: true,
  }],
  monitoringEnabled: {
    type: Boolean,
    default: true,
  },
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
  },
}, {
  timestamps: true,
});

// Generate API key before saving if not provided
AgentSchema.pre('save', function(next) {
  const agent = this;
  
  // Only generate API key if it doesn't exist
  if (!agent.apiKey) {
    agent.apiKey = crypto.randomBytes(32).toString('hex');
  }
  
  next();
});

// Prevent mongoose from creating a new model if it already exists
const Agent = mongoose.models.Agent as Model<IAgent> || 
  mongoose.model<IAgent>('Agent', AgentSchema);

export default Agent;