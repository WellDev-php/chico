// Recria a granja de demonstração: npm run demo:recriar
import "dotenv/config";
import mongoose from "mongoose";

import connectDatabase from "../database/db.js";
import demoService from "../services/demo.service.js";

await connectDatabase();
const farm = await demoService.recriar();
console.log(`Granja de demonstração recriada: ${farm.name} (${farm._id})`);
await mongoose.disconnect();
