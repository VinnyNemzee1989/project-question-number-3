//USER MODELS
//models/User.js

const mongoose= require("mongoose");
const bcrypt= require("bcryptjs")

const userSchema= new mongoose.Schema({
    username:{
        type: string, required: true, unique: true
    },
    email:{
        type: string, required: true, unique: true
    },
    password:{
        type: string, required: true
    }
});
userSchema.pre("save", async function(next){
    if(!this.isModified("password")) return next();
    this.password= await bcrypt.hash(this.password, 10);
    next();
});
userSchema.methods.matchPassword= async function(password){
    return await bcrypt.compare(password, this.password);
};

module.exports= mongoose.model("User", userSchema);

//TASK MODEL
//models/Task.js

const mongoose= require("mongoose");

const taskSchema= new mongoose.Schema({
    tittle:{
        type: string, required: true
    },
    description: string,
    category: string,
    deadline: Date,
    completed:{
        type: Boolean, default: false
    },
    user:{
        type: mongoose.Schema.Types.ObjectId, ref: "User", required: true
    },
}, {timestamps:true});

module.exports= mongoose.model("Task", taskSchema);

//Auth MIDDLEWARE
//authMiddleware.js

const jwt= require("jsonwebtoken");
const User= require("../models/User");

const protect= async(req, resizeBy, next)=>{
    let token;
    if(req.headers.authorization && req.headers.authorization.starstWith("Bearer")){
        try{
            token=
            req.headers.authorization.split("")[1];
            const decoded= jwt.verify(token, process.env.JWT_SECRET);
            req.user= await
            User.findById(decoded.id).select("_password");
            next();
        } catch(error){
            res.status(401).json({message: "Not authorized, token failed"});
        }
    } else{
        res.status(401).json({message: "Not authorized, no token"});
    }
};

module.exports={protect};

//Auth ROUTES
//authRoutes.js

const express= require("express");
const jwt= require("jsonwebtoken");
const User= require("../models/User");

const router= express.Router();

// Generate JWT
const generateToken= (id)=>{
    return jwt.sign({id}, process.env.JWT_SECRET, {expiresIn: "30d"});
};
// register
router.post("/register", async(req, res)=>{
    const{username, email, password}=req.body;
    try{
        const userExists= await User.findOne({email});
        if(userExists) return res.status(400).json({message: "User already exists"});

    const user= await User.create({username, email, password});
    res.status(201).json({
        _id: user.id,
        username: user.username,
        email: user.email,
        token: generateToken(user.id)
    });
    } catch (err) {
        res.status(500).json({message: err.message});
    }
});
//Login
router.post("/login", async(req, res)=>{
    const{email, password}= req.body;
    try{
        const user= await User.findOne({email});
        if(user&&(await User.matchPassword(password))){
            res.json({_id:user.id, username: user.username, email: user.email, token: generateToken(user.id)});
        } else{
            res.status(401).json({message: "Invalid credentials"});
        }
    } catch (err) {
        res.status(500).json({message: err.message});
    }
});

module.exports= router;

//TASK ROUTES
//taskRoutes.js

const express= require("express");
const Task= require("../models/Task");
const{protect}= require("../middleware/authMiddleware");

const router= express.Router();

//Creating task
router.post("/", protect, async(req, res)=>{
    const{tittle, description, category, deadline}= req.body;
    try{
        const task= await Task.create({
            tittle,
            description,
            category,
            deadline,
            user: req.user._id
        });
        res.status(201).json(task);
    } catch (err){
        res.status(500).json({message: err.message});
    }
});

//Get User Tasks
router.get("/", protect, async(req, res)=>{
    try{
        const tasks= await Task.find({user: req.user._id});
        res.json(tasks);
    } catch (err) {
        res.status(500).json({message: err.message});
    }
});

//Update Task
router.put("/:id", protect, async(req, res)=>{
    try{
        const task= await Task.findOne({_id: req.params.id, user: req.user._id});
        if(!task) return res.status(404).json({message: "Task not found"});
        Object.assign(task, req.body);
        const updatedTask= await task.save();
        res.json(updatedTask);
    } catch (err){
        res.status(500).json({message: err.message});
    }
});

//Delete Task
router.delete("/:id", protect, async(req, res)=>{
    try{
        const task= await Task.findOneAndDelete({_id:req.params.id, user: req.user._id});
        if(!task) return res.status(404).json({message: "Task deleted successfully"});
    } catch (err) {
        res.status(500).json({message: err.message});
    }
});

module.exports= router;

//SERVER SETUP
//server.js

const express= require("express");
const mongoose= require("mongoose");
const dotenv= require("dotenv");
const cors= require("cors");

dotenv.config();

const authRoutes= require("./routes/authRoutes");
const taskRoutes= require("./routes/taskRoutes");

const app= express();

//middleware
app.use(cors());
app.use(express.json());
//Routes
app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);
//MongoDB Connection
mongoose.connect(process.env.MONGO_URL).then(()=>console.log("MongoDB connected"))
.catch(err=>console.log(err));

const PORT= process.env.PORT||5000;
app.listen(PORT, ()=>console.log("server running on port ${PORT"));

MONGO_URL= mongodb//localhost:27017/taskmanager
JWT_SECRET= 11000000110902781054746979813836