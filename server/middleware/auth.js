const jwt=require("jsonwebtoken");


module.exports=(req,res,next)=>{
    const header=req.header.authorization;
    if(!header||header.startsWith("Bearer")){
        return res.status(401).json({message:unauthorized});
    }
    try{
        req.user=jwt.verify(header.split("")[1],process.env.JWT_SECRET);
    }
    catch(err){
        return res.status(401).json({message:"Invalid token"});
    }
}