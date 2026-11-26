import * as THREE from "three";
      import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
      import { OrbitControls } from "three/addons/controls/OrbitControls.js";

      const status = document.getElementById("status");
      const app = document.getElementById("app");

      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(innerWidth, innerHeight);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      app.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x0d1117);
      scene.fog = new THREE.Fog(0x0d1117, 45, 110);

      const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 500);
      camera.position.set(26, 20, 30);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(2.5, 9.5, 0);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.maxPolarAngle = Math.PI * 0.495;
      controls.minDistance = 8;
      controls.maxDistance = 90;
      controls.update();

      // Lights
      scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x1b2028, 1.8));

      const key = new THREE.DirectionalLight(0xfff4e0, 3.0);
      key.position.set(18, 32, 16);
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 120;
      key.shadow.camera.left = -30;
      key.shadow.camera.right = 30;
      key.shadow.camera.top = 40;
      key.shadow.camera.bottom = -10;
      scene.add(key);

      const fill = new THREE.DirectionalLight(0x9dc4ff, 1.1);
      fill.position.set(-20, 14, -16);
      scene.add(fill);

      const rim = new THREE.DirectionalLight(0xffc46b, 1.4);
      rim.position.set(-10, 8, 24);
      scene.add(rim);

      // Ground
      const ground = new THREE.Mesh(
        new THREE.CircleGeometry(70, 96),
        new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.92, metalness: 0.05 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      scene.add(ground);

      const grid = new THREE.GridHelper(60, 60, 0x2b313a, 0x1c222a);
      grid.position.y = 0.01;
      scene.add(grid);

      // Model
      const loader = new GLTFLoader();
      loader.load(
        "./modelo-lhm.glb",
        (gltf) => {
          const model = gltf.scene;
          model.traverse((o) => {
            if (o.isMesh) {
              o.castShadow = true;
              o.receiveShadow = true;
              if (o.material) o.material.envMapIntensity = 0.8;
            }
          });

          const box = new THREE.Box3().setFromObject(model);
          const center = box.getCenter(new THREE.Vector3());
          const size = box.getSize(new THREE.Vector3());
          // Model is built around origin on the ground; re-center X/Z only.
          model.position.set(-center.x, 0, -center.z);
          scene.add(model);

          const maxDim = Math.max(size.x, size.z, size.y);
          camera.position.set(maxDim * 1.35, maxDim * 0.95, maxDim * 1.25);
          controls.target.set(0, size.y * 0.45, 0);
          controls.update();

          status.remove();
        },
        undefined,
        (err) => {
          console.error(err);
          status.textContent = "Não foi possível carregar modelo-lhm.glb";
          status.style.color = "#f85149";
        }
      );

      addEventListener("resize", () => {
        camera.aspect = innerWidth / innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(innerWidth, innerHeight);
      });

      (function animate() {
        requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
      })();
