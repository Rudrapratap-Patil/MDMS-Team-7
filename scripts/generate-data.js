import fs from "node:fs";
const zoneDefs=[["Z001","Mangalore"],["Z002","Udupi"],["Z003","Surathkal"],["Z004","Mulki"]];
const zones=zoneDefs.map(([id,name],i)=>({id,name,location:"Karnataka",pincode:["575001","576101","575014","574154"][i],description:`${name} electricity distribution zone`,adminId:`U00${i+2}`,status:"Active"}));
const users=[{id:"U001",name:"Enterprise Admin",email:"enterprise@mdms.com",phone:"9876500001",role:"enterprise",zoneId:null,status:"Active"}];
const meters=[],bills=[],billDays=[],chartSeries=[],alerts=[],notifications=[],auditLogs=[],settings=[];
const people=["Rahul Kumar","Priya Sharma","Amit Verma","Neha Singh","Rohit Patel","Anjali Rao","Vikram Das","Sneha Nair","Arjun Reddy","Pooja Mehta","Karan Shah","Divya Gupta"];
let meterNo=1,billNo=1,customerNo=10;
for(let zi=0;zi<zones.length;zi++){
 const zone=zones[zi], adminId=zone.adminId;
 users.push({id:adminId,name:`${zone.name} Admin`,email:`admin.${zone.name.toLowerCase()}@mdms.com`,phone:`98765000${10+zi}`,role:"zoneAdmin",zoneId:zone.id,status:"Active"});
 for(let i=0;i<12;i++){
  const userId=`U${String(++customerNo).padStart(3,"0")}`;
  users.push({id:userId,name:people[i],email:`${people[i].toLowerCase().replace(" ",".")}.${zi+1}@example.com`,phone:`98765${String(10000+customerNo)}`,role:"customer",zoneId:zone.id,status:i===10?"Deactivated":"Active"});
  const count=i===0?2:1;
  for(let j=0;j<count;j++){
   const meterId=`M${String(meterNo++).padStart(3,"0")}`,reading=10000+zi*1200+i*115+j*400;
   meters.push({id:meterId,ownerId:userId,zoneId:zone.id,status:i===10?"Deactivated":"Active",lastReading:reading,installedDate:"2025-01-10",tariffCategory:i%4===0?"Commercial":"Domestic",address:`${100+i} Main Road, ${zone.name}`});
   if(j===0){
    for(let mo=11;mo>=0;mo--){
     const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-mo);
     const year=d.getFullYear(),month=d.getMonth(),days=new Date(year,month+1,0).getDate(),cons=150+(zi*13)+(i*4)+(11-mo)*3;
     const billId=`B${String(billNo++).padStart(4,"0")}`;
     bills.push({id:billId,userId,meterId,zoneId:zone.id,month:d.toLocaleString("en-IN",{month:"long",year:"numeric"}),amount:cons*7,dueDate:new Date(year,month,12).toISOString().slice(0,10),consumption:cons,status:mo===0?"Pending":mo===1?"Overdue":"Paid"});
     if(i===0){for(let day=1;day<=days;day++)billDays.push({id:`${billId}-D${day}`,billId,date:new Date(year,month,day).toISOString().slice(0,10),reading:reading-days*7+day*7,consumption:7,cost:49});}
    }
    if(i===0){
     for(const [period,n] of [["Day",24],["Week",7],["Month",5],["Year",12]])for(let k=0;k<n;k++)chartSeries.push({id:`C-${userId}-${period}-${k}`,scope:"customer",scopeId:userId,period,label:period==="Day"?`${String(k).padStart(2,"0")}:00`:period==="Week"?`Day ${k+1}`:period==="Month"?`Week ${k+1}`:`Month ${k+1}`,current:8+((k*7+zi*3)%19),previous:6+((k*5+zi*2)%16)});
    }
   }
  }
 }
 settings.push({id:`S-${zone.id}`,scope:"zone",zoneId:zone.id,highConsumption:500,lowConsumption:5,abnormalFrequency:6,inactiveDuration:30,emailNotifications:true,smsNotifications:true});
 for(let k=0;k<7;k++)chartSeries.push({id:`CZ-${zone.id}-${k}`,scope:"zone",scopeId:zone.id,period:"Week",label:`Day ${k+1}`,current:160+k*8+zi*11,previous:145+k*6});
}
for(let i=1;i<=24;i++){const z=zones[(i-1)%4],m=meters[(i-1)%meters.length];alerts.push({id:`A${String(i).padStart(3,"0")}`,zoneId:z.id,meterId:m.id,title:i%3===0?"Abnormal reading":i%2===0?"High consumption":"Meter communication lost",severity:i%5===0?"Critical":i%2===0?"Warning":"Info",status:i%3===0?"Open":"Resolved",createdAt:new Date(Date.now()-i*3600000).toISOString()});}
for(let i=1;i<=18;i++)notifications.push({id:`N${String(i).padStart(3,"0")}`,userId:users[5+((i-1)%48)].id,title:["Monthly bill generated","Payment due soon","Payment received","High consumption notice"][i%4],type:["Bill","Payment","Usage"][i%3],read:i%3===0,createdAt:new Date(Date.now()-i*86400000).toISOString()});
for(let i=1;i<=36;i++)auditLogs.push({id:`L${String(i).padStart(3,"0")}`,userId:users[(i-1)%users.length].id,action:i%2?"Viewed meter details":"Reviewed alert",resource:i%2?"Meter":"Alert",status:"Success",timestamp:new Date(Date.now()-i*3600000).toISOString()});
settings.push({id:"ENTERPRISE",scope:"enterprise",dataRetention:365,autoLogout:30,auditRetention:365,timeZone:"Asia/Kolkata",language:"English",currency:"INR",defaultNotifications:true});
for(const z of zones)for(let k=0;k<7;k++)chartSeries.push({id:`CE-${z.id}-${k}`,scope:"enterprise",scopeId:"all",period:"Week",label:`Day ${k+1}`,current:180+z.id.charCodeAt(3)*4+k*5,previous:165+z.id.charCodeAt(3)*3+k*4});
const db={zones,users,meters,bills,billDays,chartSeries,alerts,notifications,auditLogs,settings};
fs.writeFileSync("db.json",JSON.stringify(db,null,2));
console.log("Generated MDMS demo database:",Object.fromEntries(Object.entries(db).map(([k,v])=>[k,v.length])));
