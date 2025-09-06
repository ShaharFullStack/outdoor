class OutDo3D {
    constructor() {
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        
        this.player = new Player();
        this.player.tower = new Tower();
        
        // Define tower positions spread far apart
        this.towerPositions = [
            { x: -30, z: -30 }, // Player tower (bottom-left)
            { x: 30, z: -30 },  // Enemy 1 (bottom-right)
            { x: -30, z: 30 },  // Enemy 2 (top-left) 
            { x: 30, z: 30 }    // Enemy 3 (top-right)
        ];
        this.enemies = [];
        this.collectibleBricks = [];
        this.powerups = [];
        this.activePowerups = new Map();
        
        this.loadingState = {
            isLoading: false,
            loadingProgress: 0,
            bricksToLoad: 0,
            loadingSpeed: 3, // bricks per second
            lastLoadTime: 0
        };
        
        this.gameTime = 300;
        this.gameActive = true;
        
        this.keys = {};
        this.mouse = { x: 0, y: 0 };
        this.camera.controls = {
            yaw: 0,
            pitch: 0,
            distance: 8,
            height: 5,
            sensitivity: 0.002,
            smoothing: 0.1
        };
        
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
        this.createEnemies();
        this.spawnInitialBricks();
        this.setupControls();
        this.startGameLoop();
        
        // Initial camera setup
        this.updateCamera();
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
    
    spawnInitialBricks() {
        for (let i = 0; i < 60; i++) {
            this.spawnBrick();
        }
    }
    
    spawnBrick() {
        const brick = new Brick();
        brick.spawn(this.scene);
        this.collectibleBricks.push(brick);
    }
    
    createPlayer() {
        // Place player at first tower position
        const playerPos = this.towerPositions[0];
        this.player.create(this.scene);
        this.player.mesh.position.set(playerPos.x, 1, playerPos.z);
        this.player.position.x = playerPos.x;
        this.player.position.z = playerPos.z;
        
        // Create player tower at the same position
        this.player.tower.create(this.scene);
        this.player.tower.mesh.position.set(playerPos.x, 1.5, playerPos.z);
        this.player.tower.territoryMesh.position.set(playerPos.x, 0.01, playerPos.z);
    }
    
    createEnemies() {
        for (let i = 0; i < 3; i++) {
            const enemy = new Enemy();
            const enemyPos = this.towerPositions[i + 1]; // Use positions 1, 2, 3
            
            enemy.create(this.scene, enemyPos);
            this.enemies.push(enemy);
        }
    }
    
    setupControls() {
        window.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
        });
        
        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
        
        // Mouse movement for camera control
        window.addEventListener('mousemove', (e) => {
            if (document.pointerLockElement === this.renderer.domElement) {
                this.camera.controls.yaw -= e.movementX * this.camera.controls.sensitivity;
                this.camera.controls.pitch -= e.movementY * this.camera.controls.sensitivity;
                
                // Clamp pitch to prevent over-rotation
                this.camera.controls.pitch = Math.max(-Math.PI/2 + 0.1, Math.min(Math.PI/2 - 0.1, this.camera.controls.pitch));
            }
        });
        
        // Click to enable pointer lock
        window.addEventListener('click', () => {
            if (document.pointerLockElement !== this.renderer.domElement) {
                this.renderer.domElement.requestPointerLock();
            }
        });
        
        // Handle pointer lock changes
        document.addEventListener('pointerlockchange', () => {
            if (document.pointerLockElement === this.renderer.domElement) {
                console.log('Mouse locked - use WASD to move and mouse to look around');
            } else {
                console.log('Mouse unlocked - click to re-enable mouse look');
            }
        });
        
        // Scroll wheel for camera distance
        window.addEventListener('wheel', (e) => {
            this.camera.controls.distance = Math.max(3, Math.min(15, this.camera.controls.distance + e.deltaY * 0.01));
        });
        
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }
    
    handleClick() {
        // Click functionality removed - now auto-loads when near tower
    }
    
    updatePlayer() {
        this.player.update(this.keys, this.activePowerups, this.camera.controls.yaw);
        
        // Check if player is near tower for auto-loading
        this.checkTowerLoading();
        
        // Update camera to follow player
        this.updateCamera();
    }
    
    updateCamera() {
        const playerPos = this.player.mesh.position;
        
        // Calculate camera position based on yaw, pitch, and distance
        const cameraX = playerPos.x - Math.sin(this.camera.controls.yaw) * Math.cos(this.camera.controls.pitch) * this.camera.controls.distance;
        const cameraY = playerPos.y + this.camera.controls.height + Math.sin(this.camera.controls.pitch) * this.camera.controls.distance;
        const cameraZ = playerPos.z - Math.cos(this.camera.controls.yaw) * Math.cos(this.camera.controls.pitch) * this.camera.controls.distance;
        
        // Smooth camera movement
        this.camera.position.lerp(new THREE.Vector3(cameraX, cameraY, cameraZ), this.camera.controls.smoothing);
        
        // Always look at the player
        this.camera.lookAt(playerPos);
    }
    
    checkTowerLoading() {
        const distanceToTower = this.player.mesh.position.distanceTo(this.player.tower.mesh.position);
        const inRange = distanceToTower < this.player.tower.getInteractionRadius();
        
        if (inRange && this.player.bricks > 0 && !this.loadingState.isLoading) {
            // Start loading
            this.loadingState.isLoading = true;
            this.loadingState.bricksToLoad = this.player.bricks;
            this.loadingState.loadingProgress = 0;
            this.loadingState.lastLoadTime = Date.now();
        } else if (!inRange && this.loadingState.isLoading) {
            // Stop loading if player moves away
            this.loadingState.isLoading = false;
            this.loadingState.bricksToLoad = 0;
            this.loadingState.loadingProgress = 0;
        }
        
        // Process loading
        if (this.loadingState.isLoading) {
            this.processLoading();
        }
    }
    
    processLoading() {
        const now = Date.now();
        const timeSinceLastLoad = now - this.loadingState.lastLoadTime;
        const loadInterval = 1000 / this.loadingState.loadingSpeed; // milliseconds per brick
        
        if (timeSinceLastLoad >= loadInterval) {
            // Load one brick
            this.player.removeBrickFromBackpack();
            this.player.tower.upgrade(1, this.scene);
            this.loadingState.loadingProgress++;
            this.loadingState.lastLoadTime = now;
            
            // Check if loading complete
            if (this.player.bricks === 0) {
                this.loadingState.isLoading = false;
                this.loadingState.bricksToLoad = 0;
                this.loadingState.loadingProgress = 0;
            }
        }
    }
    
    checkBrickCollection() {
        const magnetRadius = this.activePowerups.has('magnet') ? 3 : 1.5;
        
        for (let i = this.collectibleBricks.length - 1; i >= 0; i--) {
            const brick = this.collectibleBricks[i];
            const distance = this.player.mesh.position.distanceTo(brick.mesh.position);
            
            if (distance < magnetRadius) {
                this.scene.remove(brick.mesh);
                this.collectibleBricks.splice(i, 1);
                this.player.addBrick();
                
                if (Math.random() < 0.15) {
                    this.spawnBrick();
                }
            }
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
    
    checkPlayerCollisions() {
        this.enemies.forEach(enemy => {
            const distance = this.player.mesh.position.distanceTo(enemy.mesh.position);
            
            if (distance < 2.5) {
                this.handlePlayerCollision(this.player, enemy);
            }
        });
        
        for (let i = 0; i < this.enemies.length; i++) {
            for (let j = i + 1; j < this.enemies.length; j++) {
                const distance = this.enemies[i].mesh.position.distanceTo(this.enemies[j].mesh.position);
                if (distance < 2.5) {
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
            this.dropBricks(loser);
        }
    }
    
    dropBricks(player) {
        const brickCount = player.bricks;
        
        for (let i = 0; i < brickCount; i++) {
            const angle = (i / brickCount) * Math.PI * 2;
            const radius = 2 + Math.random();
            
            const brick = new Brick();
            brick.spawn(this.scene);
            brick.mesh.position.set(
                player.mesh.position.x + Math.cos(angle) * radius,
                0.15,
                player.mesh.position.z + Math.sin(angle) * radius
            );
            
            this.collectibleBricks.push(brick);
        }
        
        player.clearBricks();
    }
    
    updateEnemyAI() {
        this.enemies.forEach(enemy => {
            enemy.updateAI(this.player, this.collectibleBricks, this.scene);
        });
    }
    
    spawnPowerup() {
        if (Math.random() < 0.02) {
            const powerup = new Powerup();
            powerup.spawn(this.scene);
            this.powerups.push(powerup.mesh);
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
                this.player.updateBackpack();
                break;
            case 'asteroid':
                this.asteroidAttack();
                break;
            case 'plus10':
                for (let i = 0; i < 10; i++) {
                    this.player.addBrick();
                }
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
            enemy.takeDamage(30);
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
    
    updateUI() {
        document.getElementById('brickCount').textContent = this.player.bricks;
        
        // Calculate and display speed multiplier
        const baseSpeed = 0.1;
        const currentSpeed = this.player.calculateSpeed();
        const speedMultiplier = currentSpeed / baseSpeed;
        document.getElementById('speedMultiplier').textContent = speedMultiplier.toFixed(1);
        
        document.getElementById('towerLevel').textContent = this.player.tower.level;
        document.getElementById('territoryRadius').textContent = Math.round(this.player.tower.territoryRadius);
        document.getElementById('timeLeft').textContent = Math.ceil(this.gameTime);
        document.getElementById('nextUpgrade').textContent = this.player.tower.getBricksForNextLevel();
        
        // Update loading progress
        const loadingIndicator = document.getElementById('loadingIndicator');
        if (this.loadingState.isLoading) {
            loadingIndicator.style.display = 'block';
            const remaining = this.player.bricks;
            const total = this.loadingState.bricksToLoad;
            const loaded = total - remaining;
            
            document.getElementById('loadingProgress').textContent = `${loaded}/${total}`;
            const percentage = (loaded / total) * 100;
            document.getElementById('loadingBar').style.width = `${percentage}%`;
        } else {
            loadingIndicator.style.display = 'none';
        }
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
            this.player.tower.updateArchers(this.enemies);
            
            // Update enemy towers
            this.enemies.forEach(enemy => {
                if (enemy.tower) {
                    const targets = [this.player, ...this.enemies.filter(e => e !== enemy)];
                    enemy.tower.updateArchers(targets);
                }
            });
        }, 100);
    }
    
    endGame() {
        this.gameActive = false;
        
        const playerTerritory = this.player.tower.territoryRadius;
        let maxEnemyTerritory = 0;
        
        this.enemies.forEach(enemy => {
            if (enemy.tower && enemy.tower.territoryRadius > maxEnemyTerritory) {
                maxEnemyTerritory = enemy.tower.territoryRadius;
            }
        });
        
        if (playerTerritory > maxEnemyTerritory) {
            alert('You Win! Your territory was the largest!');
        } else {
            alert('Game Over! An enemy had larger territory.');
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
            this.player.tower.update();
            
            // Update enemy towers
            this.enemies.forEach(enemy => {
                if (enemy.tower) {
                    enemy.tower.update();
                }
            });
        }
        
        this.renderer.render(this.scene, this.camera);
    }
}