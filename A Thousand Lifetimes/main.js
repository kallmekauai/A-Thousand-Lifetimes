
// ==========================================
// A THOUSAND LIFETIMES: A KNIGHT'S TALE
// ==========================================

let game;
let player;
let cursors;
let keys;
let obstacles;
let npcs;
let memories;
let activeScene;
let dialogueOpen = false;

const WORLD_WIDTH = 1800;
const WORLD_HEIGHT = 1200;
const SPEED = 180;
const SAVE_KEY = "a-thousand-lifetimes-save";

const mobile = {
    up: false,
    down: false,
    left: false,
    right: false
};

let progress = {
    health: 5,
    collected: [],
    metRolando: false,
    metAriza: false,
    chapterComplete: false
};

// ==========================================
// SAVE SYSTEM
// ==========================================

function saveGame() {
    localStorage.setItem(
        SAVE_KEY,
        JSON.stringify(progress)
    );
}

function loadGame() {
    try {
        const saved = localStorage.getItem(SAVE_KEY);

        if (saved) {
            progress = {
                ...progress,
                ...JSON.parse(saved)
            };
        }
    } catch (error) {
        console.warn("Could not load save:", error);
    }
}

function newGame() {
    progress = {
        health: 5,
        collected: [],
        metRolando: false,
        metAriza: false,
        chapterComplete: false
    };

    saveGame();
    startGame();
}

// ==========================================
// MAIN MENU
// ==========================================

document.getElementById("new-game")
    .addEventListener("click", newGame);

document.getElementById("continue-game")
    .addEventListener("click", () => {
        loadGame();
        startGame();
    });

function startGame() {
    if (game) return;

    document.getElementById("main-menu").hidden = true;
    document.getElementById("game-screen").hidden = false;

    game = new Phaser.Game({
        type: Phaser.AUTO,
        width: 960,
        height: 600,
        parent: "game-container",
        backgroundColor: "#426849",
        pixelArt: true,
        roundPixels: true,

        scale: {
            mode: Phaser.Scale.FIT,
            autoCenter: Phaser.Scale.CENTER_BOTH
        },

        physics: {
            default: "arcade",
            arcade: {
                gravity: { x: 0, y: 0 },
                debug: false
            }
        },

        scene: {
            preload: preload,
            create: create,
            update: update
        }
    });
}

// ==========================================
// LOAD GAME ASSETS
// ==========================================

function preload() {
    this.load.spritesheet("omar-walking",
        "assets/characters/omar.png", {
            frameWidth: 32,
            frameHeight: 48
        }
    );

    this.load.spritesheet("kauai-walking",
        "assets/characters/kauai.png", {
            frameWidth: 32,
            frameHeight: 48
        }
    );
}
// ==========================================
// CREATE GAME WORLD
// ==========================================
function create() {
    activeScene = this;

    this.physics.world.setBounds(
        0, 0, WORLD_WIDTH, WORLD_HEIGHT
    );

    this.cameras.main.setBounds(
        0, 0, WORLD_WIDTH, WORLD_HEIGHT
    );

    createTextures(this);
    createLandscape(this);

    obstacles = this.physics.add.staticGroup();
    npcs = this.physics.add.staticGroup();
    memories = this.physics.add.staticGroup();

    createEnvironment(this);
    createNPCs(this);
    createMemories(this);

    player = this.physics.add.sprite(
        900, 950, "omar"
    );

    player.setScale(2);
    player.setCollideWorldBounds(true);
    player.body.setSize(12, 12);
    player.body.setOffset(10, 18);

    this.physics.add.collider(player, obstacles);
    this.physics.add.collider(player, npcs);

    this.physics.add.overlap(
        player,
        memories,
        collectMemory,
        null,
        this
    );

    this.cameras.main.startFollow(
        player, true, 0.12, 0.12
    );

    cursors = this.input.keyboard.createCursorKeys();

    keys = this.input.keyboard.addKeys({
        up: "W",
        down: "S",
        left: "A",
        right: "D",
        interact: "E"
    });

    this.input.keyboard.on("keydown-E", interact);

    this.input.keyboard.on("keydown-ESC", closeDialogue);

    this.game.events.on("blur", () => {
        Object.keys(mobile).forEach(key => {
            mobile[key] = false;
        });

        if (player) {
            player.setVelocity(0);
        }
    });

    updateHUD();
}

// ==========================================
// TEMPORARY PIXEL ART TEXTURES
// ==========================================

function createTextures(scene) {
    const g = scene.make.graphics({ add: false });

    // Knight Omar
    g.fillStyle(0x242132);
    g.fillRect(9, 1, 14, 10);

    g.fillStyle(0xc89569);
    g.fillRect(10, 7, 12, 9);

    g.fillStyle(0x263f78);
    g.fillRect(7, 16, 18, 12);

    g.fillStyle(0xd4b477);
    g.fillRect(7, 17, 18, 3);
    g.fillRect(14, 20, 4, 7);

    g.fillStyle(0x333342);
    g.fillRect(9, 28, 5, 4);
    g.fillRect(18, 28, 5, 4);

    g.fillStyle(0xbfc8d4);
    g.fillRect(26, 13, 3, 16);

    g.generateTexture("omar", 32, 32);
    g.clear();

    // Princess Kauai
    g.fillStyle(0x30212b);
    g.fillRect(7, 3, 18, 21);

    g.fillStyle(0x9e6548);
    g.fillRect(10, 8, 12, 10);

    g.fillStyle(0xd8a0b6);
    g.fillRect(10, 18, 12, 6);
    g.fillRect(6, 24, 20, 8);

    g.fillStyle(0xe5c36c);
    g.fillRect(9, 2, 14, 4);
    g.fillRect(14, 0, 4, 4);

    g.generateTexture("kauai", 32, 32);
    g.clear();

    // Rolando
    drawFriend(g, 0x714b35, 0x446d92);
    g.generateTexture("rolando", 32, 32);
    g.clear();

    // Ariza
    drawFriend(g, 0x372a25, 0x8565a0);
    g.generateTexture("ariza", 32, 32);
    g.clear();

    // Tree
    g.fillStyle(0x213c2d);
    g.fillEllipse(32, 57, 56, 18);

    g.fillStyle(0x78533a);
    g.fillRect(27, 32, 10, 30);

    g.fillStyle(0x244c32);
    g.fillCircle(32, 25, 27);

    g.fillStyle(0x376e43);
    g.fillCircle(22, 20, 19);

    g.fillStyle(0x568c53);
    g.fillCircle(30, 12, 15);

    g.generateTexture("tree", 64, 64);
    g.clear();

    // Memory fragment
    g.fillStyle(0xffd88a, 0.2);
    g.fillCircle(16, 16, 16);

    g.fillStyle(0xe8b45f);
    g.fillPoints([
        { x: 16, y: 3 },
        { x: 26, y: 16 },
        { x: 16, y: 29 },
        { x: 6, y: 16 }
    ], true);

    g.fillStyle(0xfff2ba);
    g.fillRect(13, 8, 5, 10);

    g.generateTexture("memory", 32, 32);
    g.clear();

    // Stone wall
    g.fillStyle(0xc5c0ac);
    g.fillRect(0, 0, 32, 32);

    g.lineStyle(2, 0x929184);
    g.strokeRect(0, 0, 32, 16);
    g.strokeRect(0, 16, 32, 16);

    g.generateTexture("wall", 32, 32);

    g.destroy();
}

function drawFriend(g, hair, outfit) {
    g.fillStyle(hair);
    g.fillRect(8, 2, 16, 12);

    g.fillStyle(0xc89569);
    g.fillRect(10, 8, 12, 9);

    g.fillStyle(outfit);
    g.fillRect(7, 17, 18, 11);

    g.fillStyle(0x333342);
    g.fillRect(9, 28, 5, 4);
    g.fillRect(18, 28, 5, 4);
}

// ==========================================
// LANDSCAPE
// ==========================================

function createLandscape(scene) {
    const ground = scene.add.graphics();

    ground.fillStyle(0x527b4d);
    ground.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Grass details
    for (let i = 0; i < 4500; i++) {
        const x = Phaser.Math.Between(0, WORLD_WIDTH);
        const y = Phaser.Math.Between(0, WORLD_HEIGHT);

        ground.fillStyle(
            Phaser.Math.RND.pick([
                0x456b43,
                0x638655,
                0x78945d
            ])
        );

        ground.fillRect(x, y, 3, 5);
    }

    // Academy pathways
    ground.fillStyle(0xc8b38b);
    ground.fillRect(830, 300, 140, 900);
    ground.fillRect(300, 580, 1200, 100);

    // Stone courtyard
    ground.fillStyle(0xc9c5b6);
    ground.fillRoundedRect(650, 180, 500, 280, 20);

    ground.lineStyle(1, 0xaaa798);

    for (let x = 660; x < 1150; x += 32) {
        ground.lineBetween(x, 190, x, 450);
    }

    for (let y = 190; y < 450; y += 32) {
        ground.lineBetween(660, y, 1140, y);
    }

    // Fountain
    ground.fillStyle(0x939eaa);
    ground.fillCircle(900, 350, 75);

    ground.fillStyle(0x5896b2);
    ground.fillCircle(900, 350, 60);

    ground.fillStyle(0x94d2df);
    ground.fillCircle(900, 350, 22);

    // Flower beds
    for (let i = 0; i < 100; i++) {
        const x = Phaser.Math.Between(420, 1380);
        const y = Phaser.Math.Between(700, 800);

        if (x > 800 && x < 1000) continue;

        ground.fillStyle(0x315d3b);
        ground.fillRect(x, y, 3, 8);

        ground.fillStyle(
            Phaser.Math.RND.pick([
                0xd889a8,
                0xe6c6d6,
                0xe8ce82
            ])
        );

        ground.fillCircle(x, y, 4);
    }
}

// ==========================================
// ENVIRONMENT AND COLLISIONS
// ==========================================

function createEnvironment(scene) {
    // Trees around the map boundaries
    for (let x = 32; x < WORLD_WIDTH; x += 80) {
        addTree(x, 40);
        addTree(x, WORLD_HEIGHT - 40);
    }

    for (let y = 120; y < WORLD_HEIGHT - 80; y += 80) {
        addTree(40, y);
        addTree(WORLD_WIDTH - 40, y);
    }

    // Garden trees
    const positions = [
        [250, 250], [350, 400],
        [1450, 250], [1550, 400],
        [250, 900], [450, 950],
        [1350, 950], [1550, 900]
    ];

    positions.forEach(([x, y]) => addTree(x, y));

    // Academy building
    const castle = scene.add.graphics();

    castle.fillStyle(0xe4ddc9);
    castle.fillRect(650, 65, 500, 155);

    castle.fillStyle(0x344c79);
    castle.fillTriangle(
        620, 65, 900, -30, 1180, 65
    );

    // Towers
    [650, 1150].forEach(x => {
        castle.fillStyle(0xe4ddc9);
        castle.fillRect(x - 45, 45, 90, 185);

        castle.fillStyle(0x344c79);
        castle.fillTriangle(
            x - 60, 45, x, -25, x + 60, 45
        );
    });

    // Entrance
    castle.fillStyle(0x634b39);
    castle.fillRoundedRect(870, 130, 60, 90, 20);

    // Windows
    for (let x = 730; x <= 1070; x += 85) {
        castle.fillStyle(0x6389a9);
        castle.fillRoundedRect(x, 95, 24, 40, 8);
    }

    // Invisible collision bodies
    addBarrier(scene, 900, 145, 590, 150);
    addBarrier(scene, 900, 350, 110, 110);

    scene.add.text(900, 245, "THE ROYAL ACADEMY", {
        fontFamily: "Georgia",
        fontSize: "18px",
        color: "#433b30"
    }).setOrigin(0.5);
}

function addTree(x, y) {
    const tree = obstacles.create(x, y, "tree");

    tree.body.setSize(30, 24);
    tree.body.setOffset(17, 36);
}

function addBarrier(scene, x, y, width, height) {
    const barrier = scene.add.rectangle(
        x, y, width, height, 0xffffff, 0
    );

    obstacles.add(barrier);
}

// ==========================================
// NPC SYSTEM
// ==========================================

function createNPCs(scene) {
    addNPC(scene, 760, 850, "rolando", "Rolando");
    addNPC(scene, 1200, 500, "ariza", "Ariza");
    addNPC(scene, 900, 490, "kauai", "Kauai");
}

function addNPC(scene, x, y, texture, name) {
    const npc = npcs.create(x, y, texture);

    npc.setScale(2);
    npc.refreshBody();
    npc.body.setSize(26, 26);
    npc.body.setOffset(19, 32);

    npc.setData("name", name);

    scene.add.text(x, y - 45, name, {
        fontFamily: "Georgia",
        fontSize: "15px",
        color: "#fff2d5",
        stroke: "#202820",
        strokeThickness: 4
    }).setOrigin(0.5);
}

// ==========================================
// NPC INTERACTION
// ==========================================

function interact() {
    if (!player || dialogueOpen) return;

    let closest = null;
    let distance = 100;

    npcs.getChildren().forEach(npc => {
        const d = Phaser.Math.Distance.Between(
            player.x, player.y, npc.x, npc.y
        );

        if (d < distance) {
            distance = d;
            closest = npc;
        }
    });

    if (!closest) return;

    const name = closest.getData("name");

    switch (name) {
        case "Rolando":
            progress.metRolando = true;

            showDialogue("Rolando", [
                "Omar! Finally, you're here.",
                "I heard someone has caught your attention.",
                "Before you visit the princess, speak to Ariza. She knows where the academy's lost memories are hidden.",
                "Good luck, brother. Try not to embarrass yourself."
            ]);
            break;

        case "Ariza":
            if (!progress.metRolando) {
                showDialogue("Ariza", [
                    "You should speak to Rolando first.",
                    "He's waiting near the southern gardens."
                ]);
                break;
            }

            progress.metAriza = true;

            showDialogue("Ariza", [
                "Every great story begins somewhere.",
                "Three memory fragments are hidden throughout the academy grounds.",
                "Collect all three, then visit Kauai near the fountain.",
                "Some memories are worth holding onto forever."
            ]);
            break;

        case "Kauai":
            if (progress.chapterComplete) {
                showDialogue("Kauai", [
                    "I'm glad our paths crossed.",
                    "I wonder what adventures await us next."
                ]);
            } else if (
                progress.metAriza &&
                progress.collected.length === 3
            ) {
                showDialogue("Kauai", [
                    "You found them all?",
                    "It's funny how ordinary moments can become extraordinary memories.",
                    "Who would have thought meeting here would change everything?",
                    "This is only the beginning of our story."
                ], () => {
                    progress.chapterComplete = true;
                    saveGame();
                    updateHUD();
                });
            } else {
                showDialogue("Kauai", [
                    "Hello, Omar.",
                    "Have you explored the academy yet?",
                    "Come find me when you've collected your memories."
                ]);
            }
            break;
    }

    saveGame();
    updateHUD();
}

// ==========================================
// DIALOGUE SYSTEM
// ==========================================

let dialogueLines = [];
let dialogueIndex = 0;
let dialogueCallback = null;

function showDialogue(name, lines, callback = null) {
    dialogueOpen = true;
    dialogueLines = lines;
    dialogueIndex = 0;
    dialogueCallback = callback;

    player.setVelocity(0);

    document.getElementById("speaker").textContent = name;

    document.getElementById("dialogue-text")
        .textContent = lines[0];

    document.getElementById("dialogue").hidden = false;
}

document.getElementById("next-dialogue")
    .addEventListener("click", () => {
        dialogueIndex++;

        if (dialogueIndex < dialogueLines.length) {
            document.getElementById("dialogue-text")
                .textContent = dialogueLines[dialogueIndex];
        } else {
            const callback = dialogueCallback;
            closeDialogue();

            if (callback) callback();
        }
    });

function closeDialogue() {
    dialogueOpen = false;
    dialogueCallback = null;

    document.getElementById("dialogue").hidden = true;
}

// ==========================================
// MEMORY FRAGMENTS
// ==========================================

function createMemories(scene) {
    const locations = [
        { id: 1, x: 380, y: 620 },
        { id: 2, x: 1420, y: 620 },
        { id: 3, x: 1100, y: 850 }
    ];

    locations.forEach(location => {
        if (progress.collected.includes(location.id)) {
            return;
        }

        const fragment = memories.create(
            location.x,
            location.y,
            "memory"
        );

        fragment.setData("id", location.id);

        scene.tweens.add({
            targets: fragment,
            alpha: 0.45,
            duration: 850,
            yoyo: true,
            repeat: -1
        });
    });
}

function collectMemory(player, fragment) {
    if (!progress.metAriza) return;

    const id = fragment.getData("id");

    if (progress.collected.includes(id)) return;

    progress.collected.push(id);

    activeScene.tweens.killTweensOf(fragment);
    fragment.destroy();

    const titles = {
        1: "Memory I — The First Meeting",
        2: "Memory II — A New Friendship",
        3: "Memory III — Something More"
    };

    showDialogue("Memory Discovered", [
        titles[id],
        "Another piece of your story has been found."
    ]);

    saveGame();
    updateHUD();
}

// ==========================================
// QUEST TRACKER AND HUD
// ==========================================

function updateHUD() {
    document.getElementById("health").textContent =
        "♥ ".repeat(progress.health);

    document.getElementById("memories").textContent =
        `Memories: ${progress.collected.length}/3`;

    let quest;

    if (progress.chapterComplete) {
        quest = "Chapter I Complete!";
    } else if (!progress.metRolando) {
        quest = "Speak to Rolando";
    } else if (!progress.metAriza) {
        quest = "Find Ariza";
    } else if (progress.collected.length < 3) {
        quest = "Collect the lost memories";
    } else {
        quest = "Return to Princess Kauai";
    }

    document.getElementById("quest").textContent = quest;
}

// ==========================================
// PLAYER MOVEMENT
// ==========================================

function update() {
    if (!player) return;

    player.setVelocity(0);

    if (dialogueOpen) return;

    let x = 0;
    let y = 0;

    if (
        cursors.left.isDown ||
        keys.left.isDown ||
        mobile.left
    ) x -= 1;

    if (
        cursors.right.isDown ||
        keys.right.isDown ||
        mobile.right
    ) x += 1;

    if (
        cursors.up.isDown ||
        keys.up.isDown ||
        mobile.up
    ) y -= 1;

    if (
        cursors.down.isDown ||
        keys.down.isDown ||
        mobile.down
    ) y += 1;

    const direction = new Phaser.Math.Vector2(x, y);

    if (direction.length() > 0) {
        direction.normalize().scale(SPEED);

        player.setVelocity(direction.x, direction.y);

        if (x !== 0) {
            player.setFlipX(x < 0);
        }
    }

    // Depth sorting
    player.setDepth(player.y);

    npcs.getChildren().forEach(npc => {
        npc.setDepth(npc.y);
    });

    obstacles.getChildren().forEach(object => {
        object.setDepth(object.y);
    });
}

// ==========================================
// SAFE RESPAWN
// ==========================================

document.getElementById("reset-position")
    .addEventListener("click", () => {
        if (!player) return;

        closeDialogue();
        player.setVelocity(0);
        player.body.reset(900, 950);
    });

// ==========================================
// MOBILE CONTROLS
// ==========================================

document.querySelectorAll("[data-key]")
    .forEach(button => {
        const key = button.dataset.key;

        button.addEventListener("pointerdown", event => {
            event.preventDefault();

            button.setPointerCapture(event.pointerId);
            mobile[key] = true;
        });

        ["pointerup", "pointercancel", "lostpointercapture"]
            .forEach(eventName => {
                button.addEventListener(eventName, () => {
                    mobile[key] = false;
                });
            });
    });

document.getElementById("interact")
    .addEventListener("click", interact);
