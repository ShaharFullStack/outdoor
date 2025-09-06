class Powerup {
    constructor() {
        this.mesh = null;
    }
    
    spawn(scene) {
        const powerupTypes = ['speed', 'x2bricks', 'asteroid', 'plus10', 'magnet', 'lightning'];
        const type = powerupTypes[Math.floor(Math.random() * powerupTypes.length)];
        
        const powerupGeometry = new THREE.SphereGeometry(0.6);
        const colors = {
            speed: 0x00ff00,
            x2bricks: 0xffff00,
            asteroid: 0xff0000,
            plus10: 0x00ffff,
            magnet: 0xff00ff,
            lightning: 0xffffff
        };
        
        const powerupMaterial = new THREE.MeshLambertMaterial({ 
            color: colors[type],
            emissive: colors[type],
            emissiveIntensity: 0.2
        });
        
        this.mesh = new THREE.Mesh(powerupGeometry, powerupMaterial);
        
        const x = (Math.random() - 0.5) * 80;
        const z = (Math.random() - 0.5) * 80;
        this.mesh.position.set(x, 1, z);
        this.mesh.userData = { type, duration: 10000 };
        this.mesh.castShadow = true;
        
        // Add floating animation
        this.mesh.userData.originalY = 1;
        this.mesh.userData.floatOffset = Math.random() * Math.PI * 2;
        
        scene.add(this.mesh);
        
        // Animate the powerup
        this.animate();
    }
    
    animate() {
        if (this.mesh && this.mesh.parent) {
            this.mesh.rotation.y += 0.02;
            this.mesh.position.y = this.mesh.userData.originalY + 
                Math.sin(Date.now() * 0.005 + this.mesh.userData.floatOffset) * 0.3;
            
            requestAnimationFrame(() => this.animate());
        }
    }
}