export type Role = "user" | "zone" | "enterprise";
export interface Zone { id:string; name:string; location:string; pincode:string; description:string; adminId:string; status:string }
export interface User { id:string; name:string; email:string; phone:string; role:string; zoneId:string|null; status:string }
export interface Meter { id:string; ownerId:string; zoneId:string; status:string; lastReading:number; installedDate:string; tariffCategory:string; address:string }
export interface Bill { id:string; userId:string; meterId:string; zoneId:string; month:string; amount:number; consumption:number; dueDate:string; status:string }
export interface BillDay { id:string; billId:string; date:string; reading:number; consumption:number; cost:number }
export interface Alert { id:string; zoneId:string; meterId:string; title:string; severity:string; status:string; createdAt:string }
export interface Notification { id:string; userId:string; title:string; type:string; read:boolean; createdAt:string }
export interface AuditLog { id:string; userId:string; action:string; resource:string; status:string; timestamp:string }
export interface ChartPoint { id:string; scope:string; scopeId:string; period:string; label:string; current:number; previous:number }
