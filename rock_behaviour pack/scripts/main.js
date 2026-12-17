import { world, system } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";

const activeSessions = new Map();
const elementEffects = {
  fire: ["fire_resistance", "strength"],
  water: ["water_breathing", "conduit_power"],
  air: ["slow_falling", "jump_boost"],
  speed: ["speed", "haste"],
  earth: ["resistance", "haste"],
  ice: ["water_breathing", "slow_falling"],
  nature: ["regeneration", "night_vision"],
  healing: ["regeneration", "health_boost"]
};
const gemEffects = {
  "rock:fire_rock": ["fire_resistance"],
  "rock:waterrock": ["water_breathing"],
  "rock:airrock": ["slow_falling"],
  "rock:speedrock": ["speed"],
  "rock:healing_rock": ["regeneration"],
  "rock:lavarock": ["fire_resistance"],
  "rock:earth_gem": ["resistance"],
  "rock:ice_gem": ["slow_falling"],
  "rock:nature_gem": ["regeneration"]
};
const elementNames = ["fire","water","air","speed","earth","ice","nature","healing"];

async function showElementChoice(player) {
  if (!player || player.hasTag("rock:element_chosen")) return;
  const form = new ActionFormData()
    .title("Choose Your Element")
    .body("Choose your element. This choice is saved to your player and gives you permanent elemental buffs while you play.");
  for (const name of elementNames) form.button(name[0].toUpperCase()+name.slice(1));
  try {
    const response = await form.show(player);
    if (response.canceled || response.selection === undefined) {
      system.runTimeout(() => showElementChoice(player), 100);
      return;
    }
    const chosen = elementNames[response.selection];
    player.addTag("rock:element_chosen");
    player.addTag("rock:element:"+chosen);
    player.sendMessage("§bYour element is "+chosen.toUpperCase()+"!");
  } catch {}
}

world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
  if (initialSpawn && !player.hasTag("rock:element_chosen")) {
    system.runTimeout(() => showElementChoice(player), 40);
  }
});

world.afterEvents.itemUse.subscribe((event) => {
  const player = event.source;
  const item = event.itemStack;
  if (item.typeId !== "rock:craftingrock") return;
  const dimension = player.dimension;
  const blockX = Math.floor(player.location.x);
  const blockY = Math.floor(player.location.y);
  const blockZ = Math.floor(player.location.z);
  const originalBlock = dimension.getBlock({ x:blockX, y:blockY, z:blockZ });
  const originalTypeId = originalBlock ? originalBlock.typeId : "minecraft:air";
  player.runCommandAsync(`setblock ${blockX} ${blockY} ${blockZ} rock:ghost_table`);
  system.runTimeout(() => {
    player.runCommandAsync(`interact @s ${blockX} ${blockY} ${blockZ}`);
    activeSessions.set(player.id,{x:blockX,y:blockY,z:blockZ,restoreType:originalTypeId});
  },1);
});

system.runInterval(() => {
  for (const player of world.getAllPlayers()) {
    const chosen = elementNames.find(name => player.hasTag("rock:element:"+name));
    const equippable = player.getComponent("minecraft:equippable");
    if (chosen) {
      for (const effect of elementEffects[chosen]) {
        try { player.addEffect(effect, 50, { amplifier: 0, showParticles: false }); } catch {}
      }
    }
    if (equippable) {
      const offhand = equippable.getEquipment("Offhand");
      const effects = offhand && gemEffects[offhand.typeId];
      if (effects) for (const effect of effects) {
        try { player.addEffect(effect, 50, { amplifier: 0, showParticles: false }); } catch {}
      }
    }
  }
},30);

system.runInterval(() => {
  for (const [playerId,data] of activeSessions.entries()) {
    const player = world.getAllPlayers().find(p=>p.id===playerId);
    if (!player || Math.abs(player.location.x-data.x)>1.2 || Math.abs(player.location.z-data.z)>1.2) {
      const dimension=player?player.dimension:world.getDimension("overworld");
      dimension.runCommandAsync(`setblock ${data.x} ${data.y} ${data.z} ${data.restoreType}`);
      activeSessions.delete(playerId);
    }
  }
},1);
