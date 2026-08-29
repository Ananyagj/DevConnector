const mongoose = require("mongoose");
const validator = require("validator");
const jwt=require("jsonwebtoken")
const bcrypt=require("bcrypt")
// Allowed genders
const allowedGenders = ["male", "female", "binary"];

const UserSchema = new mongoose.Schema({
  FirstName: {
    type: String,
    required: true,
    minlength: 2,   // more practical than 5
    maxlength: 30,
    trim: true
  },

  LastName: {
    type: String,
    required: true,
    minlength: 2,
    maxlength: 30,  // allow longer last names
    trim: true
  },

  EmailId: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: 254,
    validate: {
      validator: (value) => validator.isEmail(value),
      message: "Enter a valid email"
    }
  },

  PassWord: {
    type: String,
    required: true,
    trim: true,
    validate: {
      validator: (value) => validator.isStrongPassword(value),
      message: "Password must be strong (min 8 chars, mix of uppercase, lowercase, number, symbol)"
    }
  },

  Gender: {
    type: String,
    lowercase: true,
    enum:{
      values:["male","female","other"],
      message:`{VALUE} is not valid gender`
    }
  
  },

  Age: {
    type: Number,
    min: [18, "User must be at least 18 years old"],
    max: [90, "Please enter a realistic age"],
    validate: {
      validator: Number.isInteger,
      message: "Age must be an integer"
    }
  },
PhotoUrl: {
  type: String,
  default: "",
  validate: {
    validator: (value) => {
      return (
        !value || // ✅ allow empty string (before upload)
        value.startsWith("http://") || // ✅ allow full URL
        value.startsWith("https://") || // ✅ allow HTTPS
        value.startsWith("/uploads/") || // ✅ allow local file path
        value.startsWith("data:image/") // ✅ allow base64 images
      );
    },
    message: "Enter a valid PhotoUrl",
  },
},





  About: {
    type: String,
    trim: true,
    maxlength: 500,
    default: ""
  },

  Skills: {
    type: [String],
    default: [],
    validate:{
      validator:function(arr){
        return arr.length<=10
      },
      message:"You can only add up to 10 skills."
    }
  },

  GitHubUrl: {
    type: String,
    trim: true,
    default: "",
    validate: {
      validator: function(value) {
        return !value || value.startsWith("https://github.com/");
      },
      message: "GitHub URL must be a valid GitHub profile URL"
    }
  },

  LinkedInUrl: {
    type: String,
    trim: true,
    default: "",
    validate: {
      validator: function(value) {
        return !value || value.startsWith("https://linkedin.com/") || value.startsWith("https://www.linkedin.com/");
      },
      message: "LinkedIn URL must be a valid LinkedIn profile URL"
    }
  },

  PortfolioUrl: {
    type: String,
    trim: true,
    default: "",
    validate: {
      validator: function(value) {
        return !value || value.startsWith("http://") || value.startsWith("https://");
      },
      message: "Portfolio URL must be a valid URL"
    }
  },

  ExperienceLevel: {
    type: String,
    enum: {
      values: ["beginner", "intermediate", "advanced", "expert"],
      message: "{VALUE} is not a valid experience level"
    },
    default: "beginner"
  }
}, {
  timestamps: true
});

// Create User model
UserSchema.methods.getJWT = async function () {
  const user = this;
  const payload = { User_Id: user._id };
  const secretKey = process.env.JWT_SECRET || "DevConnect@2005";
  const token = jwt.sign(payload, secretKey, { expiresIn: "1d" });
  return token;
};

UserSchema.methods.VerifyPassword = async function (PassWord) {
  // `this` refers to the user document
  const user = this;
  const isMatch = await bcrypt.compare(PassWord, user.PassWord);
  return isMatch;
};

const UserModel = mongoose.model("User", UserSchema);


module.exports = { UserModel };
