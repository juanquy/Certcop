import mongoose, { Schema, Document, Model } from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

export interface IUser extends Document {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: string;
  isActive: boolean;
  plan: 'free' | 'basic' | 'pro' | 'enterprise';
  apiKey?: string;
  organization?: string;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  activationToken?: string;
  activationExpires?: Date;
  username?: string; // Username field
  comparePassword(candidatePassword: string): Promise<boolean>;
  generateApiKey(): string;
}

const UserSchema = new Schema<IUser>({
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
  },
  username: {
    type: String,
    sparse: true,
    unique: true,
    trim: true,
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 8,
  },
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true,
  },
  lastName: {
    type: String,
    required: [true, 'Last name is required'],
    trim: true,
  },
  role: {
    type: String,
    enum: ['user', 'admin', 'superadmin'],
    default: 'user',
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  plan: {
    type: String,
    enum: ['free', 'basic', 'pro', 'enterprise'],
    default: 'free',
  },
  apiKey: {
    type: String,
    unique: true,
    sparse: true,
  },
  organization: {
    type: String,
    trim: true,
  },
  lastLoginAt: {
    type: Date,
  },
  resetPasswordToken: String,
  resetPasswordExpires: Date,
  activationToken: String,
  activationExpires: Date,
}, {
  timestamps: true,
});

// Create an index on lastLoginAt for better performance with online user queries
UserSchema.index({ lastLoginAt: -1 });

// Hash password before saving
UserSchema.pre('save', async function (next) {
  const user = this;
  
  // Only hash the password if it has been modified (or is new)
  if (!user.isModified('password')) return next();
  
  try {
    // Generate salt
    const salt = await bcrypt.genSalt(10);
    
    // Hash password
    user.password = await bcrypt.hash(user.password, salt);
    next();
  } catch (error: any) {
    return next(error);
  }
});

// Compare password method
UserSchema.methods.comparePassword = async function(candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

// Generate API key method
UserSchema.methods.generateApiKey = function(): string {
  if (!this.apiKey) {
    this.apiKey = crypto.randomBytes(32).toString('hex');
  }
  return this.apiKey;
};

// Prevent mongoose from creating a new model if it already exists
const User = mongoose.models.User as Model<IUser> || mongoose.model<IUser>('User', UserSchema);

export default User;