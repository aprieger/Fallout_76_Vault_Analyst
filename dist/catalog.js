// Seed catalog, manually curated from observed names; not a verified game-data catalog.
export const catalog = [
    ...['Light Machine Gun', 'Railway Rifle', 'Tesla Rifle', 'Drill', 'Cryolator', 'Plasma Gun', 'Submachine Gun', 'Gatling Plasma', 'Gauss Rifle', 'Flamer', 'Gatling Laser', 'Ultracite Gatling Laser', 'Broadsider', 'Minigun', '10mm Pistol', 'Combat Shotgun', 'Missile Launcher', 'All Rise', 'Bunker Buster'].map(name => ({ id: 'weapon:' + name.toLowerCase().replace(/ /g, '-'), name, category: 'weapon', aliases: [] })),
    { id: 'weapon:auto-grenade-launcher', name: 'Auto Grenade Launcher', category: 'weapon', aliases: ['Auto Gren Launcher'] },
    { id: 'armor:chassis', name: 'Power Armor Chassis', category: 'chassis', aliases: [] },
    ...['Excavator', 'Ultracite', 'X-01', 'T-45', 'T-51b', 'T-60', 'Raider Power'].flatMap(set => ['Left Arm', 'Right Arm', 'Left Leg', 'Right Leg', 'Torso', 'Helmet'].map((part, i) => ({ id: `pa:${set}:${part}`, name: `${set} ${part}`, category: 'power_armor', aliases: i < 4 ? [`PA ${set} ${['LA', 'RA', 'LL', 'RL'][i]}`] : [] }))),
    ...['Urban Scout', 'Forest Scout', 'Marine Armor', 'Heavy Metal'].flatMap(set => ['Left Arm', 'Right Arm', 'Left Leg', 'Right Leg', 'Chest Piece'].map((part, i) => ({ id: `armor:${set}:${part}`, name: `${set} ${part}`, category: 'armor', aliases: i < 4 ? [`${set} ${['LA', 'RA', 'LL', 'RL'][i]}`] : [] }))),
    ...['Military Fatigues', 'Raider Leathers', 'Vault 76 Jumpsuit', 'Vault Tec University Jumpsuit'].map(name => ({ id: 'underarmor:' + name, name, category: 'underarmor', aliases: [] }))
];
