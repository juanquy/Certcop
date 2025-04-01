import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ICertificate extends Document {
  name: string;
  domain: string;
  issuedBy: string;
  issuedTo: string;
  validFrom: Date;
  validTo: Date;
  fingerprint: string;
  status: string;
  notificationSettings: {
    enableNotifications: boolean;
    notifyDaysBefore: number;
    notifyEmails: string[];
  };
  server?: string;
  certificateContent: string;
  privateKeySecured: boolean;
  createdBy: mongoose.Types.ObjectId;
  organization?: string;
  source: string; // 'manual', 'agent', 'scan'
  createdAt: Date;
  updatedAt: Date;
}

const CertificateSchema = new Schema<ICertificate>({
  name: {
    type: String,
    required: [true, 'Certificate name is required'],
    trim: true,
  },
  domain: {
    type: String,
    required: [true, 'Domain is required'],
    trim: true,
  },
  issuedBy: {
    type: String,
    required: [true, 'Issuer is required'],
    trim: true,
  },
  issuedTo: {
    type: String,
    required: [true, 'Subject is required'],
    trim: true,
  },
  validFrom: {
    type: Date,
    required: [true, 'Valid from date is required'],
  },
  validTo: {
    type: Date,
    required: [true, 'Valid to date is required'],
  },
  fingerprint: {
    type: String,
    trim: true,
  },
  status: {
    type: String,
    enum: ['active', 'expired', 'revoked', 'warning', 'error'],
    default: 'active',
  },
  notificationSettings: {
    enableNotifications: {
      type: Boolean,
      default: true,
    },
    notifyDaysBefore: {
      type: Number,
      default: 30,
    },
    notifyEmails: [{
      type: String,
      trim: true,
    }],
  },
  server: {
    type: String,
    trim: true,
  },
  certificateContent: {
    type: String,
    required: [true, 'Certificate content is required'],
  },
  privateKeySecured: {
    type: Boolean,
    default: false,
  },
  createdBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
  },
  organization: {
    type: String,
    trim: true,
  },
  source: {
    type: String,
    enum: ['manual', 'agent', 'scan'],
    default: 'manual',
  },
}, {
  timestamps: true,
});

// Create indexes for better performance
CertificateSchema.index({ domain: 1 });
CertificateSchema.index({ validTo: 1 });
CertificateSchema.index({ createdBy: 1 });
CertificateSchema.index({ status: 1 });

// Helper function to calculate status based on expiry date
CertificateSchema.methods.calculateStatus = function(): 'active' | 'expiring' | 'expired' {
  const now = new Date();
  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(now.getDate() + 30);
  
  if (this.validTo < now) {
    return 'expired';
  } else if (this.validTo < thirtyDaysFromNow) {
    return 'expiring';
  } else {
    return 'active';
  }
};

// Prevent mongoose from creating a new model if it already exists
const Certificate = mongoose.models.Certificate as Model<ICertificate> || 
  mongoose.model<ICertificate>('Certificate', CertificateSchema);

export default Certificate;