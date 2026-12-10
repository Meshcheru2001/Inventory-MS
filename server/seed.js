import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

dotenv.config({ path: fileURLToPath(new URL("./.env", import.meta.url)) });

import bcrypt from "bcrypt";
import User from "./models/User.js";
import connectToMongoDB from "./db/connectToMongoDB.js";

const resetAdminPassword = async () => {
  try {
    const email = process.env.ADMIN_EMAIL;
    const newPassword = process.env.ADMIN_NEW_PASSWORD;

    if (!email || !newPassword) {
      console.error(
        "Missing ADMIN_EMAIL or ADMIN_NEW_PASSWORD in environment variables."
      );
      process.exitCode = 1;
      return;
    }

    await connectToMongoDB();

    const user = await User.findOne({ email });

    if (!user) {
      console.log("Admin account not found!");
      return;
    }

    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();

    console.log("Admin password reset successfully!");
    console.log("Email:", email);
  } catch (error) {
    console.error("Password reset failed:", error);
    process.exitCode = 1;
  } finally {
    process.exit();
  }
};

resetAdminPassword();