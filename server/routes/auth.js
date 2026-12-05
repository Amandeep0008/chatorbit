const express=require('express');
const bcrypt=require('bcryptjs');
const jwt=require('jsonwebtoken');
const User=require('../models/User');
const protect=require('../middleware/auth');


const router=express.Router();

const makeToken=(user)=>
    jwt.sign(
        {id:user._id,username:user.username},
        process.env.JWT_SECRET,
        {expiresIn:"7d"}
    );

    router.post("/register",async(req,res)=>{
        try{
            const{username,password}=req.body;
            if(!username||!password){
                return res.status(400).json({message:"Please provide username and password"}); 
            }
            if(password.length<6){
                return res.status(400).json({message:"Password must be at least 6 characters Long"})
            }
            const exists=await User.findOne({username});
            if(exists){
                return res.status(400).json({message:"Username already exists"});
            }
            const hashed=await bcrypt.hash(password,10);
            const user=await User.create({username,password:hashed});
            res.status(201).json({
                token:makeToken(user),
                user:{id:user._id,username:user.username},
            })
        }

        catch(err){
            console.log(err);
            res.status(500).json({message:"Server error"});

        }
    })

    router.post("/login",async(req,res)=>{
        try{
            const{username,password}=req.body;
            const user=await User.findOne({username});
            if(!user||!(await bcrypt.compare(password,user.password))){
                return res.status(401).json({message:"Invalid credentials"});
            }
            res.json({
                token:makeToken(user),
                user:{id:user._id,username:user.username},
            }); 
        }
        catch(err){
            console.log(err);
            res.status(500).json({message:"Server error"}); 
        }
    });

    router.get("/me",protect,(req,res)=>{
        res.json(req.user);
    });
    
    module.exports=router;