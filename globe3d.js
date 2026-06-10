// globe3d.js - Interactive 3D Holographic Globe using Three.js

document.addEventListener('DOMContentLoaded', () => {
    initGlobe();
});

function initGlobe() {
    const container = document.getElementById('globe-canvas-container');
    if (!container) return;

    // Set up Scene, Camera, and Renderer
    const scene = new THREE.Scene();
    
    // Smooth transition from dark sky to green haze
    scene.fog = new THREE.FogExp2(0x060913, 0.0015);

    let width = container.clientWidth;
    let height = container.clientHeight;
    
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.z = 280;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Orbit Controls for interaction
    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enableZoom = false; // Disable zoom to avoid breaking section layouts
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.6;
    controls.minPolarAngle = Math.PI / 3; // Restrict rotation to make it feel solid
    controls.maxPolarAngle = 2 * Math.PI / 3;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0x22c55e, 0.8);
    dirLight.position.set(5, 3, 5);
    scene.add(dirLight);

    const pointLight = new THREE.PointLight(0x22c55e, 1.5, 150);
    pointLight.position.set(0, 0, 100);
    scene.add(pointLight);

    // Globe Geometry Definitions
    const radius = 80;
    
    // Group to hold all globe elements (for easier rotation)
    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    // 1. Dark inner core to block particles behind
    const coreGeo = new THREE.SphereGeometry(radius - 0.5, 32, 32);
    const coreMat = new THREE.MeshBasicMaterial({
        color: 0x060913,
        transparent: true,
        opacity: 0.85
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    globeGroup.add(coreMesh);

    // 2. Holographic green grid wireframe
    const globeGeo = new THREE.SphereGeometry(radius, 24, 24);
    const globeMat = new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        wireframe: true,
        transparent: true,
        opacity: 0.25,
        blending: THREE.AdditiveBlending
    });
    const globeMesh = new THREE.Mesh(globeGeo, globeMat);
    globeGroup.add(globeMesh);

    // 3. Ring outline (Equator/Meridians) for cyber aesthetic
    const ringGeo1 = new THREE.RingGeometry(radius + 1, radius + 1.5, 64);
    const ringMat = new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.15
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat);
    ring1.rotation.x = Math.PI / 2;
    globeGroup.add(ring1);

    // 4. Dot matrix particles to represent land masses (Procedural distribution)
    // We generate clusters representing approximate coordinates of main continents
    const landParticlesGeo = new THREE.BufferGeometry();
    const particleCount = 2000;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    // Simplistic continents bounding boxes (lat/lon in radians)
    // South America, North America, Eurasia, Africa, Australia
    const continents = [
        { latMin: -55, latMax: 12, lonMin: -80, lonMax: -35 },  // SA
        { latMin: 15, latMax: 70, lonMin: -125, lonMax: -60 },  // NA
        { latMin: 5, latMax: 75, lonMin: -10, lonMax: 140 },    // Eurasia
        { latMin: -35, latMax: 35, lonMin: -15, lonMax: 50 },   // Africa
        { latMin: -40, latMax: -10, lonMin: 113, lonMax: 153 }  // Australia
    ];

    function latLonToXYZ(lat, lon, r) {
        const phi = (90 - lat) * (Math.PI / 180);
        const theta = (lon + 180) * (Math.PI / 180);
        
        return {
            x: -(r * Math.sin(phi) * Math.sin(theta)),
            y: r * Math.cos(phi),
            z: r * Math.sin(phi) * Math.cos(theta)
        };
    }

    let pIndex = 0;
    for (let i = 0; i < particleCount; i++) {
        // Choose a continent randomly or default to ocean particles
        let lat, lon;
        if (Math.random() < 0.75) {
            const cont = continents[Math.floor(Math.random() * continents.length)];
            lat = cont.latMin + Math.random() * (cont.latMax - cont.latMin);
            lon = cont.lonMin + Math.random() * (cont.lonMax - cont.lonMin);
        } else {
            // Random ocean points
            lat = -90 + Math.random() * 180;
            lon = -180 + Math.random() * 360;
        }

        // Add some noise to scatter points
        lat += (Math.random() - 0.5) * 5;
        lon += (Math.random() - 0.5) * 5;

        // Radial offset to create layers
        const rOffset = radius + (Math.random() - 0.5) * 1.5;
        const pt = latLonToXYZ(lat, lon, rOffset);

        positions[pIndex] = pt.x;
        positions[pIndex + 1] = pt.y;
        positions[pIndex + 2] = pt.z;

        // Custom green shades
        colors[pIndex] = 0.1 + Math.random() * 0.15; // R
        colors[pIndex + 1] = 0.5 + Math.random() * 0.45; // G
        colors[pIndex + 2] = 0.2 + Math.random() * 0.2; // B

        pIndex += 3;
    }

    landParticlesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    landParticlesGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Custom points material
    const pointsMat = new THREE.PointsMaterial({
        size: 1.5,
        vertexColors: true,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending
    });

    const landPoints = new THREE.Points(landParticlesGeo, pointsMat);
    globeGroup.add(landPoints);

    // 5. Environmental Initiative Markers (Pulsing glowing spheres)
    const projects = [
        { name: "Amazon Reforestation", lat: -3.46, lon: -62.2, color: 0x22c55e, type: "trees" },
        { name: "Sahara Solar Array", lat: 23.8, lon: 11.3, color: 0xf97316, type: "solar" },
        { name: "Pacific Ocean Cleanup", lat: 0.0, lon: -160.0, color: 0x06b6d4, type: "ocean" },
        { name: "Community Cookstoves (India)", lat: 20.5, lon: 78.9, color: 0xa855f7, type: "community" }
    ];

    const markerGroup = new THREE.Group();
    globeGroup.add(markerGroup);

    const markerGeo = new THREE.SphereGeometry(3, 16, 16);
    const markerMeshes = [];

    projects.forEach((proj, idx) => {
        const pt = latLonToXYZ(proj.lat, proj.lon, radius + 2);
        
        // Material with glow color
        const mat = new THREE.MeshBasicMaterial({
            color: proj.color,
            transparent: true,
            opacity: 0.8
        });
        
        const mesh = new THREE.Mesh(markerGeo, mat);
        mesh.position.set(pt.x, pt.y, pt.z);
        mesh.userData = { projInfo: proj, initialScale: 1.0 };
        
        // Add a small orbit ring around the marker
        const ringGeo = new THREE.RingGeometry(4, 5, 32);
        const ringMat = new THREE.MeshBasicMaterial({
            color: proj.color,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.4
        });
        const markerRing = new THREE.Mesh(ringGeo, ringMat);
        markerRing.position.set(pt.x, pt.y, pt.z);
        markerRing.lookAt(new THREE.Vector3(0,0,0));
        markerRing.scale.set(1.5, 1.5, 1.5);
        mesh.add(markerRing);

        markerGroup.add(mesh);
        markerMeshes.push(mesh);
    });

    // 6. External cosmic starfield
    const starsCount = 400;
    const starsGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starsCount * 3);
    for (let i = 0; i < starsCount * 3; i += 3) {
        const dist = 300 + Math.random() * 200;
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2.0 * Math.PI;
        const phi = Math.acos(2.0 * v - 1.0);
        
        starPos[i] = dist * Math.sin(phi) * Math.cos(theta);
        starPos[i + 1] = dist * Math.sin(phi) * Math.sin(theta);
        starPos[i + 2] = dist * Math.cos(phi);
    }
    starsGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starsMat = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 1.0,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending
    });
    const starfield = new THREE.Points(starsGeo, starsMat);
    scene.add(starfield);

    // Mouse Interaction: Raycaster for Clicking Markers
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    // Event listener for hover/click
    window.addEventListener('click', (event) => {
        // Calculate mouse position in normalized device coordinates
        const rect = renderer.domElement.getBoundingClientRect();
        mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(markerMeshes);

        if (intersects.length > 0) {
            const clickedMarker = intersects[0].object;
            const project = clickedMarker.userData.projInfo;
            
            // Trigger UI action (select the offset card in offset planner)
            selectOffsetProject(project.type);
        }
    });

    // Hover effect for markers
    window.addEventListener('mousemove', (event) => {
        const rect = renderer.domElement.getBoundingClientRect();
        mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(markerMeshes);

        // Reset all scales
        markerMeshes.forEach(mesh => {
            mesh.scale.set(1, 1, 1);
            mesh.material.opacity = 0.8;
        });

        // Set hovered scale
        if (intersects.length > 0) {
            document.body.style.cursor = 'pointer';
            const hoveredMarker = intersects[0].object;
            hoveredMarker.scale.set(1.4, 1.4, 1.4);
            hoveredMarker.material.opacity = 1.0;
        } else {
            // Check if cursor is on globe container
            if (event.clientX > rect.left && event.clientX < rect.right && event.clientY > rect.top && event.clientY < rect.bottom) {
                document.body.style.cursor = 'grab';
            } else {
                document.body.style.cursor = 'default';
            }
        }
    });

    // Connects 3D globe click back to HTML page offset selection
    function selectOffsetProject(projectType) {
        const offsetSection = document.getElementById('offset');
        if (offsetSection) {
            offsetSection.scrollIntoView({ behavior: 'smooth' });
            
            // Simulate click on the respective offset card
            const offsetCard = document.querySelector(`.offset-card[data-project="${projectType}"]`);
            if (offsetCard) {
                setTimeout(() => {
                    offsetCard.click();
                }, 800);
            }
        }
    }

    // Animation Loop
    let pulseTime = 0;
    const clock = new THREE.Clock();

    function animate() {
        requestAnimationFrame(animate);

        const delta = clock.getDelta();
        pulseTime += delta;

        // Auto rotate globe
        controls.update();

        // Marker pulsation
        markerMeshes.forEach((mesh, idx) => {
            const scaleOffset = 0.15 * Math.sin(pulseTime * 5 + idx);
            mesh.scale.set(
                1 + scaleOffset, 
                1 + scaleOffset, 
                1 + scaleOffset
            );
            
            // Rotate the rings around nodes
            if (mesh.children.length > 0) {
                mesh.children[0].rotation.z += 0.01;
            }
        });

        // Slow rotate external starfield opposite way
        starfield.rotation.y -= 0.0001;

        renderer.render(scene, camera);
    }

    animate();

    // Handle Window Resize
    window.addEventListener('resize', () => {
        width = container.clientWidth;
        height = container.clientHeight;
        
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        
        renderer.setSize(width, height);
    });
}
