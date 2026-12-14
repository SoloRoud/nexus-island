
import * as THREE from "three";
export interface DropRoute {
  phase:string;dropStartsAt:number;dropEndsAt:number;
  planeStart:{x:number;y:number;z:number};planeEnd:{x:number;y:number;z:number};safeZoneRadius:number;
}
export class DropPlaneView {
  private readonly group=new THREE.Group();
  private readonly safeRing:THREE.Mesh;
  private readonly materials:THREE.Material[]=[];
  constructor(private readonly scene:THREE.Scene){
    this.group.name="Nexus transport aircraft";
    const hull=this.material(0x263e50,0.62,0.32),trim=this.material(0x65f3dc,0.42,0.28);
    const glass=new THREE.MeshStandardMaterial({color:0xb9fff5,emissive:0x2a9c91,emissiveIntensity:0.8,metalness:0.55,roughness:0.18});
    this.materials.push(glass);
    const fuselage=new THREE.Mesh(new THREE.CylinderGeometry(0.48,0.58,8.4,16),hull);
    fuselage.rotation.x=Math.PI/2;fuselage.castShadow=true;this.group.add(fuselage);
    const nose=new THREE.Mesh(new THREE.ConeGeometry(0.48,1.6,16),trim);
    nose.rotation.x=Math.PI/2;nose.position.z=4.95;this.group.add(nose);
    const cockpit=new THREE.Mesh(new THREE.SphereGeometry(0.48,16,10),glass);
    cockpit.position.set(0,0.32,2.45);cockpit.scale.set(0.82,0.62,1.35);this.group.add(cockpit);
    const wing=new THREE.Mesh(new THREE.BoxGeometry(10.5,0.22,2.35),hull);
    wing.position.set(0,-0.05,0.4);wing.castShadow=true;this.group.add(wing);
    const wingAccent=new THREE.Mesh(new THREE.BoxGeometry(10.1,0.07,0.18),trim);
    wingAccent.position.set(0,0.11,0.9);this.group.add(wingAccent);
    const tailWing=new THREE.Mesh(new THREE.BoxGeometry(4.2,0.16,1.15),hull);
    tailWing.position.set(0,0.05,-3.25);this.group.add(tailWing);
    const tailFin=new THREE.Mesh(new THREE.BoxGeometry(0.18,1.35,1.6),trim);
    tailFin.position.set(0,0.64,-3.35);this.group.add(tailFin);
    for(const side of [-1,1]){
      const engine=new THREE.Mesh(new THREE.CylinderGeometry(0.28,0.34,1.9,12),hull);
      engine.rotation.x=Math.PI/2;engine.position.set(side*2.55,-0.45,0.25);this.group.add(engine);
      const turbine=new THREE.Mesh(new THREE.TorusGeometry(0.25,0.055,8,24),trim);
      turbine.position.set(side*2.55,-0.45,1.23);this.group.add(turbine);
    }
    const beacon=new THREE.PointLight(0x65f3dc,9,18);beacon.position.set(0,-0.5,0);this.group.add(beacon);
    this.group.visible=false;this.scene.add(this.group);
    this.safeRing=new THREE.Mesh(new THREE.TorusGeometry(1,0.014,8,128),new THREE.MeshBasicMaterial({color:0x65f3dc,transparent:true,opacity:0.82}));
    this.safeRing.rotation.x=Math.PI/2;this.safeRing.position.y=0.3;this.safeRing.visible=false;this.scene.add(this.safeRing);
  }
  private material(color:number,metalness:number,roughness:number):THREE.MeshStandardMaterial{
    const m=new THREE.MeshStandardMaterial({color,metalness,roughness});this.materials.push(m);return m;
  }
  update(route:DropRoute|null,nowMs=Date.now()):void{
    if(!route){this.group.visible=false;this.safeRing.visible=false;return;}
    if(route.phase==="drop"&&route.dropEndsAt>route.dropStartsAt){
      const t=THREE.MathUtils.clamp((nowMs-route.dropStartsAt)/(route.dropEndsAt-route.dropStartsAt),0,1);
      this.group.position.set(
        THREE.MathUtils.lerp(route.planeStart.x,route.planeEnd.x,t),
        THREE.MathUtils.lerp(route.planeStart.y,route.planeEnd.y,t),
        THREE.MathUtils.lerp(route.planeStart.z,route.planeEnd.z,t));
      this.group.rotation.y=Math.atan2(route.planeEnd.x-route.planeStart.x,route.planeEnd.z-route.planeStart.z);
      this.group.visible=true;
    }else this.group.visible=false;
    if(route.phase==="active"&&route.safeZoneRadius>0){this.safeRing.scale.setScalar(route.safeZoneRadius);this.safeRing.visible=true;}
    else this.safeRing.visible=false;
  }
  dispose():void{
    this.scene.remove(this.group,this.safeRing);
    this.group.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose();});
    this.materials.forEach(m=>m.dispose());
    this.safeRing.geometry.dispose();
    const ringMaterial=this.safeRing.material;
    if(Array.isArray(ringMaterial))ringMaterial.forEach(material=>material.dispose());
    else ringMaterial.dispose();
  }
}
