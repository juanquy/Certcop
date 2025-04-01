import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IPaymentSetting extends Document {
  type: string;
  name: string;
  enabled: boolean;
  mode: string;
  credentials: any;
  config: any;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSettingSchema = new Schema<IPaymentSetting>(
  {
    type: {
      type: String,
      required: [true, 'Payment type is required'],
      enum: ['paypal', 'stripe', 'other'],
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Payment name is required'],
      trim: true,
    },
    enabled: {
      type: Boolean,
      default: false,
    },
    mode: {
      type: String,
      enum: ['sandbox', 'test', 'live', 'production'],
      default: 'sandbox',
    },
    credentials: {
      type: Schema.Types.Mixed,
      required: [true, 'Credentials are required'],
    },
    config: {
      type: Schema.Types.Mixed,
      default: {},
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

// Static method to get payment settings by type
PaymentSettingSchema.statics.getByType = async function (type: string) {
  return this.findOne({ type });
};

// Static method to update payment settings by type
PaymentSettingSchema.statics.updateByType = async function (
  type: string,
  updateData: any,
  userId?: mongoose.Types.ObjectId
) {
  const data: any = { ...updateData };
  if (userId) {
    data.updatedBy = userId;
  }

  return this.findOneAndUpdate({ type }, data, { upsert: true, new: true });
};

// Interface for the model with static methods
interface IPaymentSettingModel extends Model<IPaymentSetting> {
  getByType(type: string): Promise<IPaymentSetting | null>;
  updateByType(
    type: string,
    updateData: any,
    userId?: mongoose.Types.ObjectId
  ): Promise<IPaymentSetting>;
}

// Prevent mongoose from creating a new model if it already exists
const PaymentSetting = (mongoose.models.PaymentSetting as IPaymentSettingModel) ||
  mongoose.model<IPaymentSetting, IPaymentSettingModel>('PaymentSetting', PaymentSettingSchema);

export default PaymentSetting;