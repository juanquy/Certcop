import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IAppSetting extends Document {
  category: string;
  settings: any;
  metadata?: Map<string, string>; // Store metadata like content hashes for images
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
  metadata: {
    type: Map,
    of: String,
    default: new Map(),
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
  userId?: mongoose.Types.ObjectId,
  metadata?: Map<string, string>
) {
  const updateData: any = { settings };
  if (userId) {
    updateData.updatedBy = userId;
  }
  
  // Add metadata if provided
  if (metadata) {
    updateData.metadata = metadata;
  }

  return this.findOneAndUpdate(
    { category },
    updateData,
    { upsert: true, new: true }
  );
};

// Static method to update image paths with content hashes
AppSettingSchema.statics.updateImagePath = async function(
  category: string,
  imagePath: string,
  imageUrl: string,
  contentHash: string,
  userId?: mongoose.Types.ObjectId
) {
  // Find existing document
  const existing = await this.findOne({ category });
  
  if (!existing) {
    // Create new document with initial settings
    const initialSettings = { 
      appearance: { 
        [imagePath.split('.').pop() || 'imageUrl']: imageUrl 
      } 
    };
    
    // Create metadata for content hash
    const metadata = new Map<string, string>();
    metadata.set(`${imagePath}_hash`, contentHash);
    
    return this.create({
      category,
      settings: initialSettings,
      metadata,
      updatedBy: userId
    });
  }
  
  // Document exists, update it
  // Get current settings and metadata
  const currentSettings = existing.settings || {};
  const currentMetadata = existing.metadata || new Map<string, string>();
  
  // Parse the path to update the nested structure
  // e.g., "appearance.heroImageUrl" -> settings.appearance.heroImageUrl
  const pathParts = imagePath.split('.');
  
  // Create deep copy to avoid reference issues
  const updatedSettings = JSON.parse(JSON.stringify(currentSettings));
  
  // Navigate to the nested property
  let current = updatedSettings;
  for (let i = 0; i < pathParts.length - 1; i++) {
    if (!current[pathParts[i]]) {
      current[pathParts[i]] = {};
    }
    current = current[pathParts[i]];
  }
  
  // Set the value
  current[pathParts[pathParts.length - 1]] = imageUrl;
  
  // Update metadata with content hash
  currentMetadata.set(`${imagePath}_hash`, contentHash);
  
  return this.findOneAndUpdate(
    { category },
    { 
      settings: updatedSettings,
      metadata: currentMetadata,
      updatedBy: userId || existing.updatedBy
    },
    { new: true }
  );
};

// Interface for the model with static methods
interface IAppSettingModel extends Model<IAppSetting> {
  getByCategory(category: string): Promise<IAppSetting | null>;
  updateByCategory(
    category: string, 
    settings: any, 
    userId?: mongoose.Types.ObjectId,
    metadata?: Map<string, string>
  ): Promise<IAppSetting>;
  updateImagePath(
    category: string,
    imagePath: string,
    imageUrl: string,
    contentHash: string,
    userId?: mongoose.Types.ObjectId
  ): Promise<IAppSetting>;
}

// Prevent mongoose from creating a new model if it already exists
const AppSetting = (mongoose.models.AppSetting as IAppSettingModel) || 
  mongoose.model<IAppSetting, IAppSettingModel>('AppSetting', AppSettingSchema);

export default AppSetting;