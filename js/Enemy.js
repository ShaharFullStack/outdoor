class Enemy {
    constructor() {
        this.mesh = null;
        this.bricks = 0;
        this.backpackBricks = [];
        this.health = 100;
        this.maxHealth = 100;
        this.tower = null;
        this.aiState = 'collecting';
        this.target = null;
        this.lastAction = Date.now();
        this.position = { x: 0, z: 0 };
        this.loadingState = {
            isLoading: false,
            lastLoadTime: 0,
            loadingSpeed: 3
        };
    }
    
    create(scene, position = null) {
        const enemyGeometry = new THREE.BoxGeometry(1, 2, 1);
        const colors = [0xff0000, 0x00ff00, 0xff00ff, 0xffaa00, 0xaa00ff];
        const enemyMaterial = new THREE.MeshLambertMaterial({ 
            color: colors[Math.floor(Math.random() * colors.length)] 
        });
        this.mesh = new THREE.Mesh(enemyGeometry, enemyMaterial);
        
        // Use provided position or generate random position
        let x, z;
        if (position) {
            x = position.x;
            z = position.z;
        } else {
            x = (Math.random() - 0.5) * 70;
            z = (Math.random() - 0.5) * 70;
        }
        
        this.mesh.position.set(x, 1, z);
        this.mesh.castShadow = true;
        this.position.x = x;
        this.position.z = z;
        
        // Create enemy tower immediately at their spawn position
        this.tower = new Tower();
        this.tower.create(scene);
        this.tower.mesh.position.set(x, 1.5, z);
        this.tower.territoryMesh.position.set(x, 0.01, z);
        
        // Change territory color to match enemy
        this.tower.territoryMesh.material.color.copy(enemyMaterial.color);
        this.tower.territoryMesh.material.opacity = 0.2;
        
        scene.add(this.mesh);
    }
    
    updateAI(player, collectibleBricks, scene) {
        const now = Date.now();
        if (now - this.lastAction < 800) return;
        
        this.lastAction = now;
        
        switch (this.aiState) {
            case 'collecting':
                this.handleCollecting(player, collectibleBricks, scene);
                break;
            case 'attacking':
                this.handleAttacking(player);
                break;
            case 'building':
                this.handleBuilding(scene);
                break;
        }
    }
    
    handleCollecting(player, collectibleBricks, scene) {
        const nearestBrick = this.findNearestBrick(collectibleBricks);
        const playerDistance = this.mesh.position.distanceTo(player.mesh.position);
        
        const shouldAttackPlayer = player.bricks > 0 && 
                                 this.bricks > player.bricks && 
                                 playerDistance < 12;
        
        if (shouldAttackPlayer) {
            this.aiState = 'attacking';
            this.target = player;
        } else if (nearestBrick) {
            const speed = this.calculateSpeed();
            this.moveTowards(nearestBrick.mesh.position, speed);
            
            if (this.mesh.position.distanceTo(nearestBrick.mesh.position) < 1.5) {
                const index = collectibleBricks.indexOf(nearestBrick);
                if (index > -1) {
                    scene.remove(nearestBrick.mesh);
                    collectibleBricks.splice(index, 1);
                    this.addBrick();
                }
            }
            
            if (this.bricks >= 8) {
                this.aiState = 'building';
            }
        }
    }
    
    handleAttacking(player) {
        if (player.bricks > 0) {
            const speed = this.calculateSpeed() * 1.2; // Slightly faster when attacking
            this.moveTowards(player.mesh.position, speed);
            
            if (this.mesh.position.distanceTo(player.mesh.position) > 20) {
                this.aiState = 'collecting';
                this.target = null;
            }
        } else {
            this.aiState = 'collecting';
            this.target = null;
        }
    }
    
    handleBuilding(scene) {
        // Move to tower if not close enough
        const distanceToTower = this.mesh.position.distanceTo(this.tower.mesh.position);
        
        if (distanceToTower > this.tower.getInteractionRadius()) {
            const speed = this.calculateSpeed();
            this.moveTowards(this.tower.mesh.position, speed);
            return;
        }
        
        // Start loading if not already loading
        if (this.bricks > 0 && !this.loadingState.isLoading) {
            this.loadingState.isLoading = true;
            this.loadingState.lastLoadTime = Date.now();
        }
        
        // Process loading at 3 bricks per second
        if (this.loadingState.isLoading && this.bricks > 0) {
            const now = Date.now();
            const loadInterval = 1000 / this.loadingState.loadingSpeed;
            
            if (now - this.loadingState.lastLoadTime >= loadInterval) {
                this.removeBrickFromBackpack();
                this.tower.upgrade(1, scene);
                this.loadingState.lastLoadTime = now;
            }
        }
        
        if (this.bricks === 0) {
            this.loadingState.isLoading = false;
            this.aiState = 'collecting';
        }
    }
    
    
    findNearestBrick(collectibleBricks) {
        let nearest = null;
        let minDistance = Infinity;
        
        collectibleBricks.forEach(brick => {
            const distance = this.mesh.position.distanceTo(brick.mesh.position);
            if (distance < minDistance) {
                minDistance = distance;
                nearest = brick;
            }
        });
        
        return nearest;
    }
    
    moveTowards(targetPosition, speed) {
        const direction = new THREE.Vector3();
        direction.subVectors(targetPosition, this.mesh.position).normalize();
        direction.y = 0;
        
        const movement = direction.multiplyScalar(speed);
        this.mesh.position.add(movement);
        
        this.mesh.position.x = Math.max(-45, Math.min(45, this.mesh.position.x));
        this.mesh.position.z = Math.max(-45, Math.min(45, this.mesh.position.z));
        
        this.position.x = this.mesh.position.x;
        this.position.z = this.mesh.position.z;
    }
    
    calculateSpeed() {
        // Base speed (same as player)
        const baseSpeed = 0.1;
        let totalSpeed = baseSpeed;
        
        // Add 0.005 per brick carried
        totalSpeed += this.bricks * 0.005;
        
        // Bonus tiers
        if (this.bricks >= 20) {
            // 10% bonus for 20+ bricks
            totalSpeed *= 1.1;
        }
        
        if (this.bricks >= 200) {
            // 2x total speed for 200+ bricks
            totalSpeed = baseSpeed * 2 + (this.bricks * 0.005);
        }
        
        return totalSpeed;
    }
    
    addBrick() {
        this.bricks++;
        this.addBrickToBackpack();
    }
    
    addBrickToBackpack() {
        const backpackBrick = new THREE.Mesh(
            new THREE.BoxGeometry(0.4, 0.3, 0.4),
            new THREE.MeshLambertMaterial({ color: 0xcc6600 })
        );
        
        const backpackHeight = this.backpackBricks.length * 0.3;
        backpackBrick.position.set(0, 1.5 + backpackHeight, -0.6);
        backpackBrick.castShadow = true;
        
        this.mesh.add(backpackBrick);
        this.backpackBricks.push(backpackBrick);
    }
    
    removeBrickFromBackpack() {
        if (this.backpackBricks.length > 0) {
            const brick = this.backpackBricks.pop();
            this.mesh.remove(brick);
            this.bricks--;
        }
    }
    
    clearBricks() {
        this.backpackBricks.forEach(brick => {
            this.mesh.remove(brick);
        });
        this.backpackBricks = [];
        this.bricks = 0;
    }
    
    takeDamage(amount) {
        this.health -= amount;
        if (this.health <= 0) {
            this.health = 0;
            // Enemy defeated logic could go here
        }
    }
}