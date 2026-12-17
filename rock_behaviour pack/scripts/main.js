import { world, system } from "@minecraft/server";

const activeSessions = new Map();

world.afterEvents.itemUse.subscribe((event) => {
    const player = event.source;
    const item = event.itemStack;

    // Detect if they right-clicked the portable item
    if (item.typeId === "rock:craftingrock") {
        const dimension = player.dimension;
        
        // Target coordinates right where the player is currently standing
        const blockX = Math.floor(player.location.x);
        const blockY = Math.floor(player.location.y);
        const blockZ = Math.floor(player.location.z);
        
        // Cache the original world block (e.g. air, grass, stone)
        const originalBlock = dimension.getBlock({ x: blockX, y: blockY, z: blockZ });
        const originalTypeId = originalBlock ? originalBlock.typeId : "minecraft:air";

        // 1. Force-place your CUSTOM INVISIBLE CRAFTING BLOCK right at their feet
        player.runCommandAsync(`setblock ${blockX} ${blockY} ${blockZ} rock:ghost_table`);

        // 2. Open the real 3x3 UI instantly
        system.runTimeout(() => {
            player.runCommandAsync(`interact @s ${blockX} ${blockY} ${blockZ}`);
            
            // Log the session parameters for the cleanup loop
            activeSessions.set(player.id, {
                x: blockX, y: blockY, z: blockZ,
                restoreType: originalTypeId
            });
        }, 1);
    }
});

// The Constant Cleanup Core
system.runInterval(() => {
    for (const [playerId, data] of activeSessions.entries()) {
        const player = world.getAllPlayers().find(p => p.id === playerId);
        
        // If they walk away or close the overlay screen menu, wipe the dummy block instantly
        if (!player || Math.abs(player.location.x - data.x) > 1.2 || Math.abs(player.location.z - data.z) > 1.2) {
            const dimension = player ? player.dimension : world.getDimension("overworld");
            
            // Restore the original map block profile seamlessly
            dimension.runCommandAsync(`setblock ${data.x} ${data.y} ${data.z} ${data.restoreType}`);
            activeSessions.delete(playerId);
        }
    }
}, 1); // Runs 20 times every second for instant block removal
