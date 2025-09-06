class Player {
    constructor() {
        this.mesh = null;
        this.position = { x: 0, z: 0 };
        this.bricks = 0;
        this.backpackBricks = [];
        this.speed = 0.1;
    }
    
    create(scene) {
        const playerGeometry = new THREE.BoxGeometry(1, 2, 1);
        const playerMaterial = new THREE.MeshLambertMaterial({ color: 0x0066cc });
        this.mesh = new THREE.Mesh(playerGeometry, playerMaterial);
        this.mesh.position.y = 1;
        this.mesh.castShadow = true;
        scene.add(this.mesh);
    }
    
    update(keys, activePowerups, cameraYaw) {
        const baseSpeed = this.calculateSpeed();
        const speed = activePowerups.has('speed') ? baseSpeed * 2 : baseSpeed;
        
        // Calculate movement direction based on camera yaw
        let moveX = 0;
        let moveZ = 0;
        
        if (keys['KeyW']) { // Forward
            moveX += Math.sin(cameraYaw);
            moveZ += Math.cos(cameraYaw);
        }
        if (keys['KeyS']) { // Backward
            moveX -= Math.sin(cameraYaw);
            moveZ -= Math.cos(cameraYaw);
        }
        if (keys['KeyA']) { // Left (inverted - now moves right)
            moveX += Math.cos(cameraYaw);
            moveZ -= Math.sin(cameraYaw);
        }
        if (keys['KeyD']) { // Right (inverted - now moves left)
            moveX -= Math.cos(cameraYaw);
            moveZ += Math.sin(cameraYaw);
        }
        
        // Normalize movement vector for consistent speed
        if (moveX !== 0 || moveZ !== 0) {
            const length = Math.sqrt(moveX * moveX + moveZ * moveZ);
            moveX = (moveX / length) * speed;
            moveZ = (moveZ / length) * speed;
            
            this.mesh.position.x += moveX;
            this.mesh.position.z += moveZ;
            
            // Rotate player to face movement direction
            if (moveX !== 0 || moveZ !== 0) {
                this.mesh.rotation.y = Math.atan2(moveX, moveZ);
            }
        }
        
        // Clamp position to world boundaries
        this.mesh.position.x = Math.max(-45, Math.min(45, this.mesh.position.x));
        this.mesh.position.z = Math.max(-45, Math.min(45, this.mesh.position.z));
        this.position.x = this.mesh.position.x;
        this.position.z = this.mesh.position.z;
    }
    
    calculateSpeed() {
        // Base speed
        let totalSpeed = this.speed;
        
        // Add 0.005 per brick carried
        totalSpeed += this.bricks * 0.005;
        
        // Bonus tiers
        if (this.bricks >= 20) {
            // 10% bonus for 20+ bricks
            totalSpeed *= 1.1;
        }
        
        if (this.bricks >= 200) {
            // 2x total speed for 200+ bricks
            totalSpeed = this.speed * 2 + (this.bricks * 0.005);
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
    
    updateBackpack() {
        this.clearBricks();
        for (let i = 0; i < this.bricks; i++) {
            this.addBrickToBackpack();
        }
    }
}