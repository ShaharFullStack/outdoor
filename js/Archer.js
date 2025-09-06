class Archer {
    constructor() {
        this.mesh = null;
        this.range = 8;
        this.lastShot = 0;
        this.cooldown = 2000;
        this.projectiles = [];
    }
    
    create(scene, position) {
        const archerGeometry = new THREE.ConeGeometry(0.3, 1.2);
        const archerMaterial = new THREE.MeshLambertMaterial({ color: 0x654321 });
        this.mesh = new THREE.Mesh(archerGeometry, archerMaterial);
        
        this.mesh.position.set(position.x, position.y, position.z);
        this.mesh.castShadow = true;
        scene.add(this.mesh);
    }
    
    update(enemies) {
        const now = Date.now();
        
        if (now - this.lastShot > this.cooldown) {
            const target = this.findNearestEnemy(enemies);
            
            if (target) {
                this.shoot(target);
                this.lastShot = now;
            }
        }
        
        this.updateProjectiles();
    }
    
    findNearestEnemy(enemies) {
        let nearestEnemy = null;
        let minDistance = Infinity;
        
        enemies.forEach(enemy => {
            if (enemy.health <= 0) return;
            
            const distance = this.mesh.position.distanceTo(enemy.mesh.position);
            if (distance < this.range && distance < minDistance) {
                minDistance = distance;
                nearestEnemy = enemy;
            }
        });
        
        return nearestEnemy;
    }
    
    shoot(target) {
        // Rotate archer to face target
        this.mesh.lookAt(target.mesh.position);
        
        // Create projectile
        const projectileGeometry = new THREE.SphereGeometry(0.1);
        const projectileMaterial = new THREE.MeshLambertMaterial({ color: 0xffff00 });
        const projectile = new THREE.Mesh(projectileGeometry, projectileMaterial);
        
        projectile.position.copy(this.mesh.position);
        projectile.position.y += 0.5;
        
        // Calculate direction
        const direction = new THREE.Vector3();
        direction.subVectors(target.mesh.position, projectile.position).normalize();
        
        this.projectiles.push({
            mesh: projectile,
            direction: direction,
            speed: 0.3,
            target: target,
            life: 100
        });
        
        if (this.mesh.parent) {
            this.mesh.parent.add(projectile);
        }
    }
    
    updateProjectiles() {
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const projectile = this.projectiles[i];
            
            // Move projectile
            projectile.mesh.position.add(
                projectile.direction.clone().multiplyScalar(projectile.speed)
            );
            
            // Check collision with target
            if (projectile.target && projectile.target.mesh) {
                const distance = projectile.mesh.position.distanceTo(projectile.target.mesh.position);
                
                if (distance < 1) {
                    // Hit target
                    projectile.target.takeDamage(20);
                    
                    // Remove projectile
                    if (projectile.mesh.parent) {
                        projectile.mesh.parent.remove(projectile.mesh);
                    }
                    this.projectiles.splice(i, 1);
                    continue;
                }
            }
            
            // Remove projectile after life expires
            projectile.life--;
            if (projectile.life <= 0) {
                if (projectile.mesh.parent) {
                    projectile.mesh.parent.remove(projectile.mesh);
                }
                this.projectiles.splice(i, 1);
            }
        }
    }
}