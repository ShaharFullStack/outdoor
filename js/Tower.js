class Tower {
    constructor() {
        this.mesh = null;
        this.level = 1;
        this.territoryRadius = 5;
        this.archers = [];
        this.baseRadius = 2;
        this.territoryMesh = null;
        this.bricksInLevel = 0;
        this.maxLevel = 6;
        this.bricksPerLevel = [0, 10, 25, 45, 70, 100, 140]; // Cumulative bricks needed for each level
    }
    
    create(scene) {
        this.createTowerMesh(scene);
        this.createTerritoryIndicator(scene);
        this.updateTowerAppearance();
    }
    
    createTowerMesh(scene) {
        const towerGeometry = new THREE.CylinderGeometry(1, 2, 3);
        const towerMaterial = new THREE.MeshLambertMaterial({ color: 0x8b4513 });
        this.mesh = new THREE.Mesh(towerGeometry, towerMaterial);
        this.mesh.position.set(0, 1.5, 0);
        this.mesh.castShadow = true;
        scene.add(this.mesh);
    }
    
    createTerritoryIndicator(scene) {
        const territoryGeometry = new THREE.RingGeometry(this.territoryRadius - 0.1, this.territoryRadius, 32);
        const territoryMaterial = new THREE.MeshBasicMaterial({ 
            color: 0x0066cc, 
            transparent: true, 
            opacity: 0.3,
            side: THREE.DoubleSide
        });
        this.territoryMesh = new THREE.Mesh(territoryGeometry, territoryMaterial);
        this.territoryMesh.rotation.x = -Math.PI / 2;
        this.territoryMesh.position.y = 0.01;
        scene.add(this.territoryMesh);
    }
    
    upgrade(bricksToAdd, scene) {
        this.bricksInLevel += bricksToAdd;
        
        if (this.level < this.maxLevel) {
            if (this.bricksInLevel >= this.bricksPerLevel[this.level]) {
                this.levelUp(scene);
            }
        } else {
            // Post level 6: incremental territory growth
            this.territoryRadius += bricksToAdd * 0.1;
            this.updateTerritoryIndicator();
        }
    }
    
    levelUp(scene) {
        this.level++;
        
        // Update territory radius based on level
        this.territoryRadius = 5 + (this.level - 1) * 3;
        
        // Update tower appearance
        this.updateTowerAppearance();
        this.updateTerritoryIndicator();
        
        // Add new archers based on level
        this.spawnArchersForLevel(scene);
        
        // Update existing archers' range
        this.updateArcherRanges();
    }
    
    updateTowerAppearance() {
        // Scale tower height and width based on level
        const heightScale = 1 + (this.level - 1) * 0.3;
        const widthScale = 1 + (this.level - 1) * 0.2;
        
        this.mesh.scale.set(widthScale, heightScale, widthScale);
        this.mesh.position.y = 1.5 * heightScale;
        
        // Change color slightly with level
        const colors = [0x8b4513, 0x654321, 0x4a2c2a, 0x2d1b1b, 0x1a0f0f, 0x000000];
        if (this.level <= colors.length) {
            this.mesh.material.color.setHex(colors[this.level - 1]);
        }
    }
    
    updateTerritoryIndicator() {
        if (this.territoryMesh) {
            this.territoryMesh.parent.remove(this.territoryMesh);
        }
        
        const territoryGeometry = new THREE.RingGeometry(this.territoryRadius - 0.2, this.territoryRadius, 64);
        const territoryMaterial = new THREE.MeshBasicMaterial({ 
            color: 0x0066cc, 
            transparent: true, 
            opacity: 0.3,
            side: THREE.DoubleSide
        });
        this.territoryMesh = new THREE.Mesh(territoryGeometry, territoryMaterial);
        this.territoryMesh.rotation.x = -Math.PI / 2;
        this.territoryMesh.position.y = 0.01;
        
        if (this.mesh && this.mesh.parent) {
            this.mesh.parent.add(this.territoryMesh);
        }
    }
    
    spawnArchersForLevel(scene) {
        const archersToAdd = Math.min(2, this.level); // Add up to 2 archers per level
        
        for (let i = 0; i < archersToAdd; i++) {
            const archer = new Archer();
            const angle = (this.archers.length * Math.PI * 2) / (this.level * 2);
            const radius = 2 + this.level * 0.5;
            
            archer.create(scene, {
                x: Math.cos(angle) * radius,
                y: this.mesh.position.y + 2,
                z: Math.sin(angle) * radius
            });
            
            archer.range = this.getArcherRange();
            this.archers.push(archer);
        }
    }
    
    updateArcherRanges() {
        const newRange = this.getArcherRange();
        this.archers.forEach(archer => {
            archer.range = newRange;
        });
    }
    
    getArcherRange() {
        return 8 + (this.level - 1) * 2; // Base range 8, +2 per level
    }
    
    getInteractionRadius() {
        return this.territoryRadius;
    }
    
    getBricksForNextLevel() {
        if (this.level >= this.maxLevel) {
            return "MAX";
        }
        return this.bricksPerLevel[this.level] - this.bricksInLevel;
    }
    
    updateArchers(enemies) {
        this.archers.forEach(archer => {
            archer.update(enemies);
        });
    }
    
    update() {
        // Animate territory indicator
        if (this.territoryMesh) {
            this.territoryMesh.rotation.z += 0.01;
        }
    }
}