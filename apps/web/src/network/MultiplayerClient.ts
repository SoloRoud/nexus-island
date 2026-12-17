import { Client } from "@colyseus/sdk";
export type PlayerLifeState="lobby"|"plane"|"falling"|"landed"|"eliminated";
export type MatchPhase="lobby"|"countdown"|"drop"|"active"|"finished";
export type LootType="medkit"|"shield-cell";
export type ResourceType="wood"|"stone"|"metal";
export type BuildType="wall"|"floor"|"ramp";
export interface MaterialInventory{wood:number;stone:number;metal:number;}
export interface NetworkPlayerSnapshot{
 sessionId:string;name:string;x:number;y:number;z:number;yaw:number;grounded:boolean;updatedAt:number;
 ready:boolean;lifeState:PlayerLifeState;health:number;shield:number;gliding:boolean;
}
export interface ResourceNodeSnapshot{
 id:string;type:ResourceType;name:string;x:number;y:number;z:number;available:boolean;respawnInMs:number;
}
export interface BuildPieceSnapshot{
 id:string;ownerSessionId:string;type:BuildType;x:number;y:number;z:number;yaw:number;level:number;createdAt:number;
}
export interface NetworkLootSnapshot{
 id:string;type:LootType;name:string;x:number;y:number;z:number;collected:boolean;
}
export interface MatchSnapshot{
 phase:MatchPhase;serverTime:number;playerCount:number;readyCount:number;aliveCount:number;
 countdownEndsAt:number;dropStartsAt:number;dropEndsAt:number;
 planeStart:{x:number;y:number;z:number};planeEnd:{x:number;y:number;z:number};
 safeZoneStartsAt:number;safeZoneRadius:number;winnerSessionId:string|null;winnerName:string|null;
 eventMessage:string;loot:NetworkLootSnapshot[];resources:ResourceNodeSnapshot[];buildPieces:BuildPieceSnapshot[];
}
export interface NetworkInventory{items:LootType[];health:number;shield:number;materials:MaterialInventory;}
export interface NetworkWelcome{
 sessionId:string;player:NetworkPlayerSnapshot;players:NetworkPlayerSnapshot[];maxPlayers:number;
 match:MatchSnapshot;inventory:NetworkInventory;
}
export interface PlayerTransform{x:number;y:number;z:number;yaw:number;grounded:boolean;gliding:boolean;}
interface RoomLike{
 sessionId:string;send(type:string,payload:unknown):void;
 onMessage(type:string,callback:(payload:unknown)=>void):void;
 onLeave(callback:(code:number)=>void):void;
 onError(callback:(code:number,message?:string)=>void):void;
 leave():Promise<unknown>;
}
function isRecord(value:unknown):value is Record<string,unknown>{return typeof value==="object"&&value!==null;}
function readSnapshot(value:unknown):NetworkPlayerSnapshot|null{
 if(!isRecord(value))return null;
 const {sessionId,name,x,y,z,yaw,grounded,updatedAt}=value;
 if(typeof sessionId!=="string"||typeof name!=="string"||
   typeof x!=="number"||!Number.isFinite(x)||typeof y!=="number"||!Number.isFinite(y)||
   typeof z!=="number"||!Number.isFinite(z)||typeof yaw!=="number"||!Number.isFinite(yaw)||
   typeof grounded!=="boolean"||typeof updatedAt!=="number"||!Number.isFinite(updatedAt))return null;
 const states:PlayerLifeState[]=["lobby","plane","falling","landed","eliminated"];
 return{sessionId,name,x,y,z,yaw,grounded,updatedAt,ready:value.ready===true,
   lifeState:states.includes(value.lifeState as PlayerLifeState)?value.lifeState as PlayerLifeState:"lobby",
   health:typeof value.health==="number"?value.health:100,shield:typeof value.shield==="number"?value.shield:0,
   gliding:value.gliding===true};
}
function readSnapshots(value:unknown):NetworkPlayerSnapshot[]{
 return Array.isArray(value)?value.map(readSnapshot).filter((entry):entry is NetworkPlayerSnapshot=>entry!==null):[];
}
function readLoot(value:unknown):NetworkLootSnapshot[]{
 if(!Array.isArray(value))return[];
 return value.filter(isRecord).flatMap(item=>{
  if(typeof item.id!=="string"||(item.type!=="medkit"&&item.type!=="shield-cell")||
    typeof item.name!=="string"||typeof item.x!=="number"||typeof item.y!=="number"||typeof item.z!=="number")return[];
  return[{id:item.id,type:item.type,name:item.name,x:item.x,y:item.y,z:item.z,collected:item.collected===true}];
 });
}
function readResources(value:unknown):ResourceNodeSnapshot[]{
 if(!Array.isArray(value))return[];
 return value.filter(isRecord).flatMap(node=>{
  if(typeof node.id!=="string"||(node.type!=="wood"&&node.type!=="stone"&&node.type!=="metal")||
    typeof node.name!=="string"||typeof node.x!=="number"||typeof node.y!=="number"||typeof node.z!=="number")return[];
  return[{id:node.id,type:node.type,name:node.name,x:node.x,y:node.y,z:node.z,
    available:node.available!==false,respawnInMs:typeof node.respawnInMs==="number"?node.respawnInMs:0}];
 });
}
function readBuildPieces(value:unknown):BuildPieceSnapshot[]{
 if(!Array.isArray(value))return[];
 return value.filter(isRecord).flatMap(piece=>{
  if(typeof piece.id!=="string"||typeof piece.ownerSessionId!=="string"||
    (piece.type!=="wall"&&piece.type!=="floor"&&piece.type!=="ramp")||
    typeof piece.x!=="number"||typeof piece.y!=="number"||typeof piece.z!=="number"||typeof piece.yaw!=="number")return[];
  return[{id:piece.id,ownerSessionId:piece.ownerSessionId,type:piece.type,x:piece.x,y:piece.y,z:piece.z,yaw:piece.yaw,
    level:typeof piece.level==="number"?piece.level:0,
    createdAt:typeof piece.createdAt==="number"?piece.createdAt:0}];
 });
}
function readPoint(value:unknown,fallback:{x:number;y:number;z:number}){
 if(!isRecord(value))return fallback;
 return{x:typeof value.x==="number"?value.x:fallback.x,y:typeof value.y==="number"?value.y:fallback.y,
   z:typeof value.z==="number"?value.z:fallback.z};
}
function readMatchSnapshot(value:unknown):MatchSnapshot|null{
 if(!isRecord(value))return null;
 const phases:MatchPhase[]=["lobby","countdown","drop","active","finished"];
 if(!phases.includes(value.phase as MatchPhase))return null;
 return{phase:value.phase as MatchPhase,serverTime:typeof value.serverTime==="number"?value.serverTime:Date.now(),
  playerCount:typeof value.playerCount==="number"?value.playerCount:0,readyCount:typeof value.readyCount==="number"?value.readyCount:0,
  aliveCount:typeof value.aliveCount==="number"?value.aliveCount:0,
  countdownEndsAt:typeof value.countdownEndsAt==="number"?value.countdownEndsAt:0,
  dropStartsAt:typeof value.dropStartsAt==="number"?value.dropStartsAt:0,
  dropEndsAt:typeof value.dropEndsAt==="number"?value.dropEndsAt:0,
  planeStart:readPoint(value.planeStart,{x:-54,y:54,z:-44}),planeEnd:readPoint(value.planeEnd,{x:54,y:54,z:44}),
  safeZoneStartsAt:typeof value.safeZoneStartsAt==="number"?value.safeZoneStartsAt:0,
  safeZoneRadius:typeof value.safeZoneRadius==="number"?value.safeZoneRadius:68,
  winnerSessionId:typeof value.winnerSessionId==="string"?value.winnerSessionId:null,
  winnerName:typeof value.winnerName==="string"?value.winnerName:null,
  eventMessage:typeof value.eventMessage==="string"?value.eventMessage:"",
  loot:readLoot(value.loot),resources:readResources(value.resources),buildPieces:readBuildPieces(value.buildPieces)};
}
function readInventory(value:unknown):NetworkInventory{
 if(!isRecord(value))return{items:[],health:100,shield:0,materials:{wood:0,stone:0,metal:0}};
 const items=Array.isArray(value.items)?value.items.filter((item):item is LootType=>item==="medkit"||item==="shield-cell"):[];
 const materials=isRecord(value.materials)?value.materials:{};
 return{items,health:typeof value.health==="number"?value.health:100,shield:typeof value.shield==="number"?value.shield:0,
  materials:{wood:typeof materials.wood==="number"?materials.wood:0,
    stone:typeof materials.stone==="number"?materials.stone:0,metal:typeof materials.metal==="number"?materials.metal:0}};
}
export class MultiplayerClient{
 private client:Client|null=null;private room:RoomLike|null=null;private _sessionId:string|null=null;private lastPingSentAt=0;
 onStatus?:(status:string)=>void;onWelcome?:(welcome:NetworkWelcome)=>void;
 onPlayersSnapshot?:(players:NetworkPlayerSnapshot[])=>void;onMatchState?:(match:MatchSnapshot)=>void;
 onPlayerDropped?:(player:NetworkPlayerSnapshot)=>void;onPlayerLanded?:(player:NetworkPlayerSnapshot)=>void;
 onInventoryUpdated?:(inventory:NetworkInventory)=>void;onLootUpdated?:(items:NetworkLootSnapshot[])=>void;
 onResourcesUpdated?:(nodes:ResourceNodeSnapshot[])=>void;onBuildPiecesUpdated?:(pieces:BuildPieceSnapshot[])=>void;
 onBuildRejected?:(reason:string)=>void;
 onMatchEvent?:(message:string)=>void;onPlayerEliminated?:(reason:string)=>void;
 onLatency?:(milliseconds:number)=>void;onCorrection?:(player:NetworkPlayerSnapshot,reason:string)=>void;
 constructor(private readonly serverUrl:string){}
 get sessionId():string|null{return this._sessionId;}
 get connected():boolean{return this.room!==null;}
 async connect(playerName:string):Promise<void>{
  if(this.room)return;this.onStatus?.("CONNECTING");
  try{
   this.client=new Client(this.serverUrl);
   const joined=await this.client.joinOrCreate("nexus_players",{name:playerName});
   const room=joined as unknown as RoomLike;this.room=room;this._sessionId=room.sessionId;
   room.onMessage("welcome",payload=>{
    if(!isRecord(payload))return;
    const player=readSnapshot(payload.player),match=readMatchSnapshot(payload.match);
    if(!player||!match||typeof payload.sessionId!=="string")return;
    this._sessionId=payload.sessionId;
    const welcome:NetworkWelcome={sessionId:payload.sessionId,player,players:readSnapshots(payload.players),
      maxPlayers:typeof payload.maxPlayers==="number"?payload.maxPlayers:16,match,inventory:readInventory(payload.inventory)};
    this.onWelcome?.(welcome);this.onPlayersSnapshot?.(welcome.players);this.onMatchState?.(match);
    this.onLootUpdated?.(match.loot);this.onResourcesUpdated?.(match.resources);
    this.onBuildPiecesUpdated?.(match.buildPieces);this.onInventoryUpdated?.(welcome.inventory);
    this.onStatus?.("ONLINE · "+welcome.players.length+"/"+welcome.maxPlayers);
   });
   room.onMessage("players-snapshot",payload=>this.onPlayersSnapshot?.(readSnapshots(payload)));
   room.onMessage("match-state",payload=>{
    const match=readMatchSnapshot(payload);if(!match)return;
    this.onMatchState?.(match);this.onLootUpdated?.(match.loot);this.onResourcesUpdated?.(match.resources);
    this.onBuildPiecesUpdated?.(match.buildPieces);
   });
   room.onMessage("resource-snapshot",payload=>this.onResourcesUpdated?.(readResources(payload)));
   room.onMessage("build-snapshot",payload=>this.onBuildPiecesUpdated?.(readBuildPieces(payload)));
   room.onMessage("build-rejected",payload=>{
    if(isRecord(payload)&&typeof payload.reason==="string")this.onBuildRejected?.(payload.reason);
   });
   room.onMessage("player-dropped",payload=>{const p=readSnapshot(payload);if(p)this.onPlayerDropped?.(p);});
   room.onMessage("player-landed",payload=>{const p=readSnapshot(payload);if(p)this.onPlayerLanded?.(p);});
   room.onMessage("inventory-updated",payload=>this.onInventoryUpdated?.(readInventory(payload)));
   room.onMessage("loot-snapshot",payload=>this.onLootUpdated?.(readLoot(payload)));
   room.onMessage("match-event",payload=>{if(isRecord(payload)&&typeof payload.message==="string")this.onMatchEvent?.(payload.message);});
   room.onMessage("player-eliminated",payload=>this.onPlayerEliminated?.(
    isRecord(payload)&&typeof payload.reason==="string"?payload.reason:"match-ended"));
   room.onMessage("movement-rejected",payload=>{
    if(!isRecord(payload))return;const p=readSnapshot(payload.player);
    if(p&&p.sessionId===this._sessionId)this.onCorrection?.(p,typeof payload.reason==="string"?payload.reason:"server-correction");
   });
   room.onMessage("pong",()=>{if(this.lastPingSentAt>0){this.onLatency?.(performance.now()-this.lastPingSentAt);this.lastPingSentAt=0;}});
   room.onLeave(code=>{this.room=null;this._sessionId=null;this.onStatus?.("DISCONNECTED · "+code);});
   room.onError((code,message)=>{this.onStatus?.("NETWORK ERROR · "+code);if(message)console.warn("[nexus network]",message);});
   room.send("request-sync",{});this.lastPingSentAt=performance.now();room.send("ping",{});this.onStatus?.("JOINED · SYNCING");
  }catch(error){this.room=null;this._sessionId=null;this.onStatus?.("SERVER UNAVAILABLE");throw error;}
 }
 readyUp():void{this.room?.send("ready-up",{});}
 requestDrop():void{this.room?.send("drop-request",{});}
 collectItem(itemId:string):void{this.room?.send("collect-item",{itemId});}
 useItem():void{this.room?.send("use-item",{});}
 harvestResource(nodeId:string):void{this.room?.send("harvest-resource",{nodeId});}
 placeBuild(type:BuildType,x:number,z:number,yaw:number,level=0):void{this.room?.send("place-build",{type,x,z,yaw,level});}
 sendTransform(transform:PlayerTransform):void{this.room?.send("player-transform",transform);}
 async disconnect():Promise<void>{const room=this.room;this.room=null;this._sessionId=null;if(room)await room.leave();this.onStatus?.("OFFLINE");}
}
