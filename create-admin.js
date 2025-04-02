// Script to create an initial admin user if none exists
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: '.env.local' });

// Default admin credentials (can be overridden with environment variables)
const DEFAULT_ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@certcop.com';
const DEFAULT_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@1234';
const DEFAULT_ADMIN_FIRST_NAME = process.env.ADMIN_FIRST_NAME || 'System';
const DEFAULT_ADMIN_LAST_NAME = process.env.ADMIN_LAST_NAME || 'Administrator';

// MongoDB connection
async function connectToDatabase() {
  try {
    const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/certcop';
    
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB successfully');
    
    return true;
  } catch (error) {
    console.error('MongoDB connection error:', error);
    return false;
  }
}

// Define User schema (simplified version of the full User model)
const UserSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: true,
    minlength: 8,
  },
  firstName: {
    type: String,
    required: true,
    trim: true,
  },
  lastName: {
    type: String,
    required: true,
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
}, {
  timestamps: true,
});

// Create the User model using the schema
const User = mongoose.models.User || mongoose.model('User', UserSchema);

// Function to check if any admin exists
async function checkAdminExists() {
  try {
    const adminCount = await User.countDocuments({ 
      role: { $in: ['admin', 'superadmin'] } 
    });
    
    return adminCount > 0;
  } catch (error) {
    console.error('Error checking for admin users:', error);
    return false;
  }
}

// Function to create admin user
async function createAdminUser() {
  try {
    // Check if the admin email is already in use (even by a non-admin user)
    const existingUser = await User.findOne({ email: DEFAULT_ADMIN_EMAIL });
    if (existingUser) {
      // If user exists but is not an admin, promote to admin
      if (existingUser.role !== 'admin' && existingUser.role !== 'superadmin') {
        existingUser.role = 'superadmin';
        await existingUser.save();
        console.log(`Existing user ${DEFAULT_ADMIN_EMAIL} promoted to superadmin`);
        return true;
      } else {
        console.log(`Admin user ${DEFAULT_ADMIN_EMAIL} already exists`);
        return true;
      }
    }

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(DEFAULT_ADMIN_PASSWORD, salt);

    // Create new admin user
    const adminUser = new User({
      email: DEFAULT_ADMIN_EMAIL,
      password: hashedPassword,
      firstName: DEFAULT_ADMIN_FIRST_NAME,
      lastName: DEFAULT_ADMIN_LAST_NAME,
      role: 'superadmin',
      isActive: true,
      plan: 'enterprise', // Give the admin the highest plan by default
    });

    await adminUser.save();
    
    console.log(`Admin user created successfully: ${DEFAULT_ADMIN_EMAIL}`);
    console.log('Admin credentials:');
    console.log(`- Email: ${DEFAULT_ADMIN_EMAIL}`);
    console.log(`- Password: ${DEFAULT_ADMIN_PASSWORD}`);
    console.log('IMPORTANT: Change this password after first login for security!');
    
    return true;
  } catch (error) {
    console.error('Error creating admin user:', error);
    return false;
  }
}

// Main function
async function main() {
  console.log('Checking for admin users...');
  
  // Connect to the database
  const connected = await connectToDatabase();
  if (!connected) {
    process.exit(1);
  }
  
  // Check if admin already exists
  const adminExists = await checkAdminExists();
  
  if (adminExists) {
    console.log('Admin user already exists. No action needed.');
  } else {
    console.log('No admin users found. Creating initial admin user...');
    const created = await createAdminUser();
    
    if (!created) {
      console.error('Failed to create admin user');
      process.exit(1);
    }
  }
  
  // Close the database connection
  await mongoose.disconnect();
  console.log('Database connection closed');
  
  process.exit(0);
}

// Run the main function
main().catch(error => {
  console.error('Unhandled error:', error);
  process.exit(1);
});