import "dotenv/config";
import pg from "pg";
import { randomBytes, scrypt as scryptCallback } from "node:crypto";
import { promisify } from "node:util";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const scrypt=promisify(scryptCallback);
const rl=createInterface({input,output});
const email=(await rl.question("Correo del administrador: ")).trim().toLowerCase();
const nombre=(await rl.question("Nombre del administrador: ")).trim();
const password=await rl.question("Contraseña (mínimo 15 caracteres): ");
rl.close();
if(!process.env.DATABASE_URL) throw new Error("Falta DATABASE_URL en backend/.env");
if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Correo inválido.");
if(!nombre || password.length<15 || password.length>128) throw new Error("Nombre obligatorio y contraseña entre 15 y 128 caracteres.");
const salt=randomBytes(16);
const digest=await scrypt(password,salt,64,{N:131072,r:8,p:1,maxmem:256*1024*1024});
const hash=`scrypt$${salt.toString("hex")}$${Buffer.from(digest).toString("hex")}`;
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.NODE_ENV==="production"?{rejectUnauthorized:true}:undefined});
try{
 const role=await pool.query("SELECT id FROM roles WHERE nombre='administrador'");
 if(!role.rowCount) throw new Error("No existe el rol administrador. Ejecuta primero las migraciones.");
 const result=await pool.query(
  `INSERT INTO usuarios (rol_id,nombre,email,password_hash)
   VALUES ($1,$2,$3,$4)
   ON CONFLICT (email) DO UPDATE SET nombre=EXCLUDED.nombre,password_hash=EXCLUDED.password_hash,rol_id=EXCLUDED.rol_id,activo=TRUE,updated_at=NOW()
   RETURNING id,email`,
  [role.rows[0].id,nombre,email,hash]
 );
 console.log("Administrador creado/actualizado:",result.rows[0]);
}finally{await pool.end();}
