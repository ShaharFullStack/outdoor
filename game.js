class OutDo3D {
    constructor() {
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        
        this.player = {
            mesh: null,
            position: { x: 0, z: 0 },
            bricks: 0,
            backpackBricks: [],
            speed: 0.1,
            boostedSpeed: false
        };
        
        this.castle = {
            health: 100,
            bricks: [],
            territory: 0
        };
        
        this.enemies = [];
        this.collectibleBricks = [];
        this.archers = [];
        this.powerups = [];
        this.activePowerups = new Map();
        
        this.gameTime = 300;
        this.gameActive = true;
        
        this.keys = {};
        this.mouse = { x: 0, y: 0 };
        
        this.init();
        this.animate();
    }
    
    init() {
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setClearColor(0x87CEEB);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        document.getElementById('gameContainer').appendChild(this.renderer.domElement);
        
        this.setupLights();
        this.createTerrain();
        this.createPlayer();
        this.spawnInitialBricks();
        this.createEnemies();
        this.setupControls();
        this.startGameLoop();
        
        this.camera.position.set(0, 10, 10);
        this.camera.lookAt(0, 0, 0);
    }
    
    setupLights() {
        const ambientLight = new THREE.AmbientLight(0x404040, 0.4);
        this.scene.add(ambientLight);
        
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(50, 50, 0);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        this.scene.add(directionalLight);
    }
    
    createTerrain() {
        const groundGeometry = new THREE.PlaneGeometry(100, 100);
        const groundMaterial = new THREE.MeshLambertMaterial({ color: 0x4a7c59 });
        const ground = new THREE.Mesh(groundGeometry, groundMaterial);
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        this.scene.add(ground);
    }
    
    createPlayer() {
        const playerGeometry = new THREE.BoxGeometry(1, 2, 1);
        const playerMaterial = new THREE.MeshLambertMaterial({ color: 0x0066cc });
        this.player.mesh = new THREE.Mesh(playerGeometry, playerMaterial);
        this.player.mesh.position.y = 1;
        this.player.mesh.castShadow = true;
        this.scene.add(this.player.mesh);
    }
    
    spawnInitialBricks() {
        for (let i = 0; i < 50; i++) {
            this.spawnBrick();
        }
    }
    
    spawnBrick() {
        const brickGeometry = new THREE.BoxGeometry(0.5, 0.3, 0.5);
        const brickMaterial = new THREE.MeshLambertMaterial({ color: 0xcc6600 });
        const brick = new THREE.Mesh(brickGeometry, brickMaterial);
        
        const x = (Math.random() - 0.5) * 80;
        const z = (Math.random() - 0.5) * 80;
        brick.position.set(x, 0.15, z);
        brick.castShadow = true;
        
        this.collectibleBricks.push(brick);
        this.scene.add(brick);
    }
    
    createEnemies() {
        for (let i = 0; i < 3; i++) {
            this.createEnemy();
        }
    }
    
    createEnemy() {
        const enemyGeometry = new THREE.BoxGeometry(1, 2, 1);
        const colors = [0xff0000, 0x00ff00, 0xff00ff];
        const enemyMaterial = new THREE.MeshLambertMaterial({ 
            color: colors[Math.floor(Math.random() * colors.length)] 
        });
        const enemy = new THREE.Mesh(enemyGeometry, enemyMaterial);
        
        const x = (Math.random() - 0.5) * 60;
        const z = (Math.random() - 0.5) * 60;
        enemy.position.set(x, 1, z);
        enemy.castShadow = true;
        
        const enemyData = {
            mesh: enemy,
            bricks: 0,
            backpackBricks: [],
            health: 100,
            castle: { bricks: [], health: 100 },
            aiState: 'collecting',
            target: null,
            lastAction: Date.now()
        };
        
        this.enemies.push(enemyData);
        this.scene.add(enemy);
    }
    
    setupControls() {
        window.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
        });
        
        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
        
        window.addEventListener('mousemove', (e) => {
            this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
            this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
        });
        
        window.addEventListener('click', () => {
            this.placeBrick();
        });
        
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }
    
    updatePlayer() {
        const speed = this.activePowerups.has('speed') ? this.player.speed * 2 : this.player.speed;
        
        if (this.keys['KeyW']) {
            this.player.position.z -= speed;
            this.player.mesh.position.z -= speed;
        }
        if (this.keys['KeyS']) {
            this.player.position.z += speed;
            this.player.mesh.position.z += speed;
        }
        if (this.keys['KeyA']) {
            this.player.position.x -= speed;
            this.player.mesh.position.x -= speed;
        }
        if (this.keys['KeyD']) {
            this.player.position.x += speed;
            this.player.mesh.position.x += speed;
        }
        
        this.player.mesh.position.x = Math.max(-45, Math.min(45, this.player.mesh.position.x));
        this.player.mesh.position.z = Math.max(-45, Math.min(45, this.player.mesh.position.z));
        this.player.position.x = this.player.mesh.position.x;
        this.player.position.z = this.player.mesh.position.z;
        
        this.camera.position.x = this.player.mesh.position.x;
        this.camera.position.z = this.player.mesh.position.z + 10;
        this.camera.lookAt(this.player.mesh.position);
    }
    
    checkBrickCollection() {
        const magnetRadius = this.activePowerups.has('magnet') ? 3 : 1.5;
        
        for (let i = this.collectibleBricks.length - 1; i >= 0; i--) {
            const brick = this.collectibleBricks[i];
            const distance = this.player.mesh.position.distanceTo(brick.position);
            
            if (distance < magnetRadius) {
                this.scene.remove(brick);
                this.collectibleBricks.splice(i, 1);
                this.player.bricks++;
                this.addBrickToBackpack(this.player, brick);
                
                if (Math.random() < 0.1) {
                    this.spawnBrick();
                }
            }
        }
    }
    
    addBrickToBackpack(player, brick) {
        const backpackBrick = new THREE.Mesh(
            new THREE.BoxGeometry(0.4, 0.3, 0.4),
            new THREE.MeshLambertMaterial({ color: 0xcc6600 })
        );
        
        const backpackHeight = player.backpackBricks.length * 0.3;
        backpackBrick.position.set(0, 1.5 + backpackHeight, -0.6);
        backpackBrick.castShadow = true;
        
        player.mesh.add(backpackBrick);
        player.backpackBricks.push(backpackBrick);
    }
    
    removeBrickFromBackpack(player) {
        if (player.backpackBricks.length > 0) {
            const brick = player.backpackBricks.pop();
            player.mesh.remove(brick);
            player.bricks--;
        }
    }
    
    dropAllBricks(player) {
        const droppedBricks = [];
        
        player.backpackBricks.forEach((backpackBrick, index) => {
            player.mesh.remove(backpackBrick);
            
            const droppedBrick = new THREE.Mesh(
                new THREE.BoxGeometry(0.5, 0.3, 0.5),
                new THREE.MeshLambertMaterial({ color: 0xcc6600 })
            );
            
            const angle = (index / player.backpackBricks.length) * Math.PI * 2;
            const radius = 2;
            droppedBrick.position.set(
                player.mesh.position.x + Math.cos(angle) * radius,
                0.15,
                player.mesh.position.z + Math.sin(angle) * radius
            );
            droppedBrick.castShadow = true;
            
            this.collectibleBricks.push(droppedBrick);
            this.scene.add(droppedBrick);
            droppedBricks.push(droppedBrick);
        });
        
        player.backpackBricks = [];
        player.bricks = 0;
        
        return droppedBricks;
    }

    placeBrick() {
        if (this.player.bricks > 0) {
            const brickGeometry = new THREE.BoxGeometry(1, 0.5, 1);
            const brickMaterial = new THREE.MeshLambertMaterial({ color: 0x8b4513 });
            const brick = new THREE.Mesh(brickGeometry, brickMaterial);
            
            brick.position.set(
                Math.round(this.player.mesh.position.x),
                this.castle.bricks.length * 0.5 + 0.25,
                Math.round(this.player.mesh.position.z)
            );
            brick.castShadow = true;
            
            this.castle.bricks.push(brick);
            this.scene.add(brick);
            this.removeBrickFromBackpack(this.player);
            
            if (this.castle.bricks.length % 5 === 0) {
                this.spawnArcher();
            }
        }
    }
    
    spawnArcher() {
        const archerGeometry = new THREE.ConeGeometry(0.3, 1);
        const archerMaterial = new THREE.MeshLambertMaterial({ color: 0x654321 });
        const archer = new THREE.Mesh(archerGeometry, archerMaterial);
        
        const castleBrick = this.castle.bricks[this.castle.bricks.length - 1];
        archer.position.copy(castleBrick.position);
        archer.position.y += 1;
        archer.castShadow = true;
        
        this.archers.push({
            mesh: archer,
            lastShot: 0,
            cooldown: 2000
        });
        
        this.scene.add(archer);
    }
    
    updateEnemyAI() {
        this.enemies.forEach(enemy => {
            const now = Date.now();
            if (now - enemy.lastAction < 1000) return;
            
            enemy.lastAction = now;
            
            if (enemy.aiState === 'collecting') {
                const nearestBrick = this.findNearestBrick(enemy.mesh.position);
                const playerDistance = enemy.mesh.position.distanceTo(this.player.mesh.position);
                
                const shouldAttackPlayer = this.player.bricks > 0 && enemy.bricks > this.player.bricks && playerDistance < 10;
                
                if (shouldAttackPlayer) {
                    enemy.aiState = 'attacking';
                    enemy.target = this.player;
                } else if (nearestBrick) {
                    this.moveTowards(enemy.mesh, nearestBrick.position, 0.05);
                    
                    if (enemy.mesh.position.distanceTo(nearestBrick.position) < 1.5) {
                        const index = this.collectibleBricks.indexOf(nearestBrick);
                        if (index > -1) {
                            this.scene.remove(nearestBrick);
                            this.collectibleBricks.splice(index, 1);
                            enemy.bricks++;
                            this.addBrickToBackpack(enemy, nearestBrick);
                        }
                    }
                    
                    if (enemy.bricks >= 5) {
                        enemy.aiState = 'building';
                    }
                }
            } else if (enemy.aiState === 'attacking') {
                if (enemy.target && enemy.target.bricks > 0) {
                    this.moveTowards(enemy.mesh, enemy.target.mesh.position, 0.08);
                    
                    if (enemy.mesh.position.distanceTo(enemy.target.mesh.position) > 15) {
                        enemy.aiState = 'collecting';
                        enemy.target = null;
                    }
                } else {
                    enemy.aiState = 'collecting';
                    enemy.target = null;
                }
            } else if (enemy.aiState === 'building') {
                if (enemy.bricks > 0) {
                    this.enemyPlaceBrick(enemy);
                    this.removeBrickFromBackpack(enemy);
                }
                
                if (enemy.bricks === 0) {
                    enemy.aiState = 'collecting';
                }
            }
        });
    }
    
    findNearestBrick(position) {
        let nearest = null;
        let minDistance = Infinity;
        
        this.collectibleBricks.forEach(brick => {
            const distance = position.distanceTo(brick.position);
            if (distance < minDistance) {
                minDistance = distance;
                nearest = brick;
            }
        });
        
        return nearest;
    }
    
    moveTowards(mesh, targetPosition, speed) {
        const direction = new THREE.Vector3();
        direction.subVectors(targetPosition, mesh.position).normalize();
        mesh.position.add(direction.multiplyScalar(speed));
    }
    
    enemyPlaceBrick(enemy) {
        const brickGeometry = new THREE.BoxGeometry(1, 0.5, 1);
        const brickMaterial = new THREE.MeshLambertMaterial({ color: enemy.mesh.material.color });
        const brick = new THREE.Mesh(brickGeometry, brickMaterial);
        
        brick.position.set(
            Math.round(enemy.mesh.position.x),
            enemy.castle.bricks.length * 0.5 + 0.25,
            Math.round(enemy.mesh.position.z)
        );
        brick.castShadow = true;
        
        enemy.castle.bricks.push(brick);
        this.scene.add(brick);
    }
    
    spawnPowerup() {
        if (Math.random() < 0.02) {
            const powerupTypes = ['speed', 'x2bricks', 'asteroid', 'plus10', 'magnet', 'lightning'];
            const type = powerupTypes[Math.floor(Math.random() * powerupTypes.length)];
            
            const powerupGeometry = new THREE.SphereGeometry(0.5);
            const colors = {
                speed: 0x00ff00,
                x2bricks: 0xffff00,
                asteroid: 0xff0000,
                plus10: 0x00ffff,
                magnet: 0xff00ff,
                lightning: 0xffffff
            };
            
            const powerupMaterial = new THREE.MeshLambertMaterial({ color: colors[type] });
            const powerup = new THREE.Mesh(powerupGeometry, powerupMaterial);
            
            const x = (Math.random() - 0.5) * 80;
            const z = (Math.random() - 0.5) * 80;
            powerup.position.set(x, 1, z);
            powerup.userData = { type, duration: 10000 };
            
            this.powerups.push(powerup);
            this.scene.add(powerup);
        }
    }
    
    checkPowerupCollection() {
        for (let i = this.powerups.length - 1; i >= 0; i--) {
            const powerup = this.powerups[i];
            const distance = this.player.mesh.position.distanceTo(powerup.position);
            
            if (distance < 1.5) {
                this.activatePowerup(powerup.userData.type);
                this.scene.remove(powerup);
                this.powerups.splice(i, 1);
            }
        }
    }
    
    activatePowerup(type) {
        const now = Date.now();
        
        switch (type) {
            case 'speed':
                this.activePowerups.set('speed', now + 10000);
                break;
            case 'x2bricks':
                this.player.bricks *= 2;
                break;
            case 'asteroid':
                this.asteroidAttack();
                break;
            case 'plus10':
                this.player.bricks += 10;
                break;
            case 'magnet':
                this.activePowerups.set('magnet', now + 10000);
                break;
            case 'lightning':
                this.activePowerups.set('lightning', now + 10000);
                break;
        }
        
        this.updatePowerupDisplay();
    }
    
    asteroidAttack() {
        this.enemies.forEach(enemy => {
            enemy.castle.health -= 30;
            enemy.castle.bricks.forEach(brick => {
                if (Math.random() < 0.3) {
                    this.scene.remove(brick);
                }
            });
            enemy.castle.bricks = enemy.castle.bricks.filter(brick => brick.parent);
        });
    }
    
    updatePowerups() {
        const now = Date.now();
        const expired = [];
        
        this.activePowerups.forEach((endTime, type) => {
            if (now > endTime) {
                expired.push(type);
            }
        });
        
        expired.forEach(type => {
            this.activePowerups.delete(type);
        });
        
        if (expired.length > 0) {
            this.updatePowerupDisplay();
        }
    }
    
    updatePowerupDisplay() {
        const powerupDiv = document.getElementById('powerups');
        powerupDiv.innerHTML = '';
        
        this.activePowerups.forEach((endTime, type) => {
            const remaining = Math.ceil((endTime - Date.now()) / 1000);
            const div = document.createElement('div');
            div.className = 'powerup';
            div.textContent = `${type}: ${remaining}s`;
            powerupDiv.appendChild(div);
        });
    }
    
    checkPlayerCollisions() {
        this.enemies.forEach(enemy => {
            const distance = this.player.mesh.position.distanceTo(enemy.mesh.position);
            
            if (distance < 2) {
                this.handlePlayerCollision(this.player, enemy);
            }
        });
        
        for (let i = 0; i < this.enemies.length; i++) {
            for (let j = i + 1; j < this.enemies.length; j++) {
                const distance = this.enemies[i].mesh.position.distanceTo(this.enemies[j].mesh.position);
                if (distance < 2) {
                    this.handlePlayerCollision(this.enemies[i], this.enemies[j]);
                }
            }
        }
    }
    
    handlePlayerCollision(player1, player2) {
        if (player1.bricks === 0 && player2.bricks === 0) return;
        
        let winner, loser;
        
        if (player1.bricks > player2.bricks) {
            winner = player1;
            loser = player2;
        } else if (player2.bricks > player1.bricks) {
            winner = player2;
            loser = player1;
        } else {
            return;
        }
        
        if (loser.bricks > 0) {
            this.dropAllBricks(loser);
        }
    }
    
    updateUI() {
        document.getElementById('brickCount').textContent = this.player.bricks;
        document.getElementById('castleHealth').textContent = this.castle.health;
        document.getElementById('territory').textContent = Math.round(this.castle.territory);
        document.getElementById('timeLeft').textContent = Math.ceil(this.gameTime);
    }
    
    startGameLoop() {
        const gameInterval = setInterval(() => {
            if (!this.gameActive) {
                clearInterval(gameInterval);
                return;
            }
            
            this.gameTime -= 0.1;
            
            if (this.gameTime <= 0) {
                this.endGame();
                clearInterval(gameInterval);
            }
            
            this.spawnPowerup();
            this.updatePowerups();
        }, 100);
    }
    
    endGame() {
        this.gameActive = false;
        
        const playerTerritory = this.castle.bricks.length;
        let maxEnemyTerritory = 0;
        
        this.enemies.forEach(enemy => {
            if (enemy.castle.bricks.length > maxEnemyTerritory) {
                maxEnemyTerritory = enemy.castle.bricks.length;
            }
        });
        
        if (playerTerritory > maxEnemyTerritory) {
            alert('You Win! You had the most territory!');
        } else {
            alert('Game Over! An enemy had more territory.');
        }
    }
    
    animate() {
        requestAnimationFrame(() => this.animate());
        
        if (this.gameActive) {
            this.updatePlayer();
            this.checkBrickCollection();
            this.checkPowerupCollection();
            this.checkPlayerCollisions();
            this.updateEnemyAI();
            this.updateUI();
        }
        
        this.renderer.render(this.scene, this.camera);
    }
}

const game = new OutDo3D();