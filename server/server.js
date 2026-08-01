require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { body, validationResult } = require("express-validator");

const app = express();
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "*",
  })
);
app.use(express.json());

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
  },
  { timestamps: true }
);

const employeeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    department: { type: String, required: true, trim: true },
    salary: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);
const Employee = mongoose.model("Employee", employeeSchema);

const employeeRules = [
  body("name").trim().notEmpty().withMessage("Name must be entered."),
  body("email").isEmail().withMessage("Please enter a valid email."),
  body("department").trim().notEmpty().withMessage("Department must be entered."),
  body("salary").isFloat({ min: 0 }).withMessage("Salary must be 0 or more."),
];

function sendValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  next();
}

function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Please login first before entering the website." });
  }

  try {
    const token = header.split(" ")[1];
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token." });
  }
}

app.post(
  "/api/auth/login",
  [
    body("email").isEmail().withMessage("Please enter a valid email."),
    body("password").notEmpty().withMessage("Password is must required."),
  ],
  sendValidationErrors,
  async (req, res) => {
    try {
      const user = await User.findOne({ email: req.body.email.toLowerCase() });
      if (!user) 
      {
        return res.status(400).json({ message: "Invalid email or password." });
      }

      const ok = await bcrypt.compare(req.body.password, user.password);
      if (!ok) 
      {
        return res.status(400).json({ message: "Invalid email or password." });
      }

      const token = jwt.sign(
        { id: user._id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
      );

      res.json({ token, email: user.email });
    } 
    catch 
    {
      res.status(500).json({ message: "Login failed." });
    }
  }
);

app.get("/api/employees", auth, async (req, res) => 
{
  try {
    const employees = await Employee.find().sort({ createdAt: -1 });
    res.json(employees);
  } catch {
    res.status(500).json({ message: "Could not load employees." });
  }
});

app.get("/api/employees/:id", auth, async (req, res) => 
  {
  try 
  {
    if (!mongoose.isValidObjectId(req.params.id)) 
    {
      return res.status(400).json({ message: "Invalid employee id." });
    }

    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ message: "Employee not found." });
    res.json(employee);
  } 
  catch 
  {
    res.status(500).json({ message: "Could not load employee." });
  }
});

app.post("/api/employees", auth, employeeRules, sendValidationErrors, async (req, res) => 
{
  try 
  {
    const employee = await Employee.create(req.body);
    res.status(201).json(employee);
  } 
  catch (error)
  {
    if (error.code === 11000) {
      return res.status(400).json({ errors: [{ msg: "Email already exists." }] });
    }
    res.status(500).json({ message: "Could not add employee." });
  }
});

app.put("/api/employees/:id", auth, employeeRules, sendValidationErrors, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid employee id." });
    }

    const employee = await Employee.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!employee) return res.status(404).json({ message: "Employee not found." });
    res.json(employee);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ errors: [{ msg: "Email already exists." }] });
    }
    res.status(500).json({ message: "Could not update employee." });
  }
});

app.delete("/api/employees/:id", auth, async (req, res) => 
{
  try 
  {
    if (!mongoose.isValidObjectId(req.params.id)) 
    {
      return res.status(400).json({ message: "Invalid employee id." });
    }

    const employee = await Employee.findByIdAndDelete(req.params.id);
    if (!employee) return res.status(404).json({ message: "Employee not found." });
    res.json({ message: "Employee deleted." });
  } 
  catch 
  {
    res.status(500).json({ message: "Could not delete employee." });
  }
});

async function createDefaultUser() {
  const email = "eishaasim30@gmail.com";
  const password = await bcrypt.hash("eisha123", 10);

  await User.findOneAndUpdate(
    { email },
    { email, password },
    { upsert: true, new: true }
  );

  console.log("Login ready: eishaasim30@gmail.com / eisha123");
}

const port = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    await createDefaultUser();
    app.listen(port, () => console.log(`Server running on port ${port}`));
  })
  .catch((error) => console.log("MongoDB connection error:", error.message));
