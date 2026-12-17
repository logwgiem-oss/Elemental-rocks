import { world, system, EquipmentSlot } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";

const ELEMENTS = [
  { id:"fire", name:"Fire", desc:"Strength and fire resistance.", effects:[["strength",0],["fire_resistance",0]] },
  { id:"water", name:"Water", desc:"Water breathing and faster swimming.", effects:[["water_breathing",0],["dolphins_grace",0]] },
  { id:"air", name:"Air", desc:"Slow falling and speed.", effects:[["slow_falling",0],["speed",0]] },
  { id:"lightning", name:"Lightning", desc:"Quick movement and haste.", effects:[["speed",1],["haste",0]] },
  { id:"earth", name:"Earth", desc:"Extra protection and strength.", effects:[["resistance",0],["strength",0]] },
  { id:"ice", name:"Ice", desc:"Protection and swift movement.", effects:[["resistance",0],["speed",0]] },
  { id:"nature", name:"Nature", desc:"Regeneration and improved health.", effects:[["regeneration",0],["health_boost",0]] },
  { id:"healing", name:"Healing", desc:"Regeneration and fire resistance.", effects:[["regeneration",1],["fire_resistance",0]] }
];

// Holding a gem in the offhand grants its elemental powers.
const GEM_EFFECTS = {
  "rock:fire_gem":[["strength",0],["fire_resistance",0]],
  "rock:water_gem":[["water_breathing",0],["dolphins_grace",0]],
  "rock:lightning_gem":[["speed",1],["haste",0]],
  "rock:earth_gem":[["resistance",0],["strength",0]],
  "rock:ice_gem":[["resistance",0],["speed",0]],
  "rock:nature_gem":[["regeneration",0],["health_boost",0]],
  "rock:fire_rock":[["fire_resistance",0]],
  "rock:waterrock":[["water_breathing",0]],
  "rock:airrock":[["slow_falling",0]],
  "rock:speedrock":[["speed",0]],
  "rock:healing_rock":[["regeneration",0]],
  "rock:lavarock":[["fire_resistance",0]]
};

function apply(player,effects,duration=100){
  for(const [effect,amplifier] of effects){
    try{player.addEffect(effect,duration,{amplifier,showParticles:false});}catch{}
  }
}

async function choose(player){
  const form=new ActionFormData().title("Choose Your Element").body("Your choice is permanent in this world. Choose your element:");
  for(const element of ELEMENTS) form.button(element.name+"\n"+element.desc);
  try{
    const result=await form.show(player);
    if(result.canceled||result.selection===undefined){system.runTimeout(()=>choose(player),40);return;}
    const chosen=ELEMENTS[result.selection]; if(!chosen)return;
    player.addTag("elemental:chosen"); player.addTag("elemental:"+chosen.id);
    player.sendMessage("§bYour element is "+chosen.name+"! Your powers are active.");
    apply(player,chosen.effects,200);
  }catch{system.runTimeout(()=>choose(player),40);}
}

world.afterEvents.playerSpawn.subscribe(({player,initialSpawn})=>{
  if(!initialSpawn||player.hasTag("elemental:chosen"))return;
  system.runTimeout(()=>{if(!player.hasTag("elemental:chosen"))choose(player);},30);
});

system.runInterval(()=>{
  for(const player of world.getAllPlayers()){
    const chosen=ELEMENTS.find(e=>player.hasTag("elemental:"+e.id));
    if(chosen)apply(player,chosen.effects,80);
    try{
      const offhand=player.getComponent("minecraft:equippable")?.getEquipment(EquipmentSlot.Offhand);
      const powers=offhand?GEM_EFFECTS[offhand.typeId]:undefined;
      if(powers)apply(player,powers,80);
    }catch{}
  }
},40);
