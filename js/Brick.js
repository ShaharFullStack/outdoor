class Brick {
    constructor() {
        this.mesh = null;
    }
    
    spawn(scene) {
        const brickGeometry = new THREE.BoxGeometry(0.5, 0.3, 0.5);
        const brickMaterial = new THREE.MeshLambertMaterial({ color: 0xcc6600 });
        this.mesh = new THREE.Mesh(brickGeometry, brickMaterial);
        
        const x = (Math.random() - 0.5) * 80;
        const z = (Math.random() - 0.5) * 80;
        this.mesh.position.set(x, 0.15, z);
        this.mesh.castShadow = true;
        
        // Add slight rotation for variety
        this.mesh.rotation.y = Math.random() * Math.PI * 2;
        
        scene.add(this.mesh);
    }
}