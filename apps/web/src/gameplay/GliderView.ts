import * as THREE from "three";
export class GliderView{
 private readonly root=new THREE.Group();
 constructor(private readonly scene:THREE.Scene){
  this.root.name="Nexus player paraglider";
  const canopyMaterial=new THREE.MeshStandardMaterial({color:0x65f3dc,emissive:0x0b726c,emissiveIntensity:0.45,side:THREE.DoubleSide,roughness:0.48,metalness:0.2});
  const canopy=new THREE.Mesh(new THREE.SphereGeometry(2.65,32,12,0,Math.PI*2,0,Math.PI/2),canopyMaterial);
  canopy.scale.set(1.25,0.65,0.72);canopy.position.y=4.25;this.root.add(canopy);
  const cords=new THREE.LineBasicMaterial({color:0xe7fff9,transparent:true,opacity:0.82});
  for(const side of [-1,1])for(const span of [-1.6,0,1.6]){
   const pts=[new THREE.Vector3(span*1.15,4.1+(1-Math.abs(span)/2)*0.22,side*0.72),new THREE.Vector3(span*0.18,1.55,side*0.22)];
   this.root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),cords));
  }
  this.root.visible=false;this.scene.add(this.root);
 }
 update(position:THREE.Vector3,yaw:number,visible:boolean):void{
  this.root.position.set(position.x,position.y,position.z);this.root.rotation.y=yaw;this.root.visible=visible;
 }
 dispose():void{
  this.scene.remove(this.root);
  this.root.traverse(o=>{
   if(!(o instanceof THREE.Mesh)&&!(o instanceof THREE.Line))return;
   o.geometry.dispose();const m=o.material;if(Array.isArray(m))m.forEach(x=>x.dispose());else m.dispose();
  });
 }
}
