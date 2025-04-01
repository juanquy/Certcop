import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IAppSetting extends Document {
  category: string;
  settings: any;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const AppSettingSchema = new Schema<IAppSetting>({
  category: {
    type: String,
    required: [true, 'Category is required'],
    unique: true,
    trim: true,
  },
  settings: {
    type: Schema.Types.Mixed,
    required: [true, 'Settings are required'],
  },
  updatedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
  },
}, {
  timestamps: true,
});

// Static method to get settings by category
AppSettingSchema.statics.getByCategory = async function(category: string) {
  return this.findOne({ category });
};

// Static method to update settings by category
AppSettingSchema.statics.updateByCategory = async function(
  category: string, 
  settings: any, 
  userId?: mongoose.Types.ObjectId
) {
  const updateData: any = { settings };
  if (userId) {
    updateData.updatedBy = userId;
  }

  return this.findOneAndUpdate(
    { category },
    updateData,
    { upsert: true, new: true }
  );
};

// Interface for the model with static methods
interface IAppSettingModel extends Model<IAppSetting> {
  getByCategory(category: string): Promise<IAppSetting | null>;
  updateByCategory(
    category: string, 
    settings: any, 
    userId?: mongoose.Types.ObjectId
  ): Promise<IAppSetting>;
}

// Prevent mongoose from creating a new model if it already exists
const AppSetting = (mongoose.models.AppSetting as IAppSettingModel) || 
  mongoose.model<IAppSetting, IAppSettingModel>('AppSetting', AppSettingSchema);

export default AppSetting;