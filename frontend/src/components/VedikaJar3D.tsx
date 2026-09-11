import React, { useEffect, useRef } from 'react'
import * as THREE from 'three'
// @ts-ignore — three/addons is the official v136+ path
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

interface Props {
    className?: string
    /** Driven externally by scroll: 0=forward-facing, 1=rotated ~8deg */
    rotationProgress?: React.MutableRefObject<number>
}

export const VedikaJar3D: React.FC<Props> = ({ className = '' }) => {
    const mountRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const mount = mountRef.current
        if (!mount) return

        const W = mount.clientWidth || 500
        const H = mount.clientHeight || 500

        /* ── Scene ─────────────────────────────────── */
        const scene = new THREE.Scene()

        const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 100)
        camera.position.set(0, 0.2, 6.2)

        /* ── Renderer ──────────────────────────────── */
        const renderer = new THREE.WebGLRenderer({
            alpha: true,
            antialias: true,
            powerPreference: 'high-performance',
        })
        renderer.setSize(W, H)
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
        renderer.toneMapping = THREE.ACESFilmicToneMapping
        renderer.toneMappingExposure = 1.18
        renderer.shadowMap.enabled = true
        renderer.shadowMap.type = THREE.PCFSoftShadowMap
        mount.appendChild(renderer.domElement)

        /* ── Warm Cinematic Lighting ───────────────── */
        // Soft warm ambient — mimics the golden-hour diffuse in the product photo
        scene.add(new THREE.AmbientLight(0xfff5e6, 1.5))

        // Key light — top-front-right, warm white, casting soft shadows
        const key = new THREE.DirectionalLight(0xfffbe8, 2.8)
        key.position.set(3, 7, 6)
        key.castShadow = true
        key.shadow.mapSize.setScalar(1024)
        key.shadow.camera.near = 0.5
        key.shadow.camera.far = 50
        scene.add(key)

        // Rim light — back-left, amber, creates the gold lid highlight
        const rim = new THREE.DirectionalLight(0xf59e0b, 2.0)
        rim.position.set(-6, 3, -4)
        scene.add(rim)

        // Fill — below, very warm, bounces off the "surface" the jar sits on
        const fill = new THREE.DirectionalLight(0xfef3c7, 1.1)
        fill.position.set(0, -4, 5)
        scene.add(fill)

        // Cap specular point — makes the gold lid sparkle
        const capPt = new THREE.PointLight(0xffed94, 2.6, 14)
        capPt.position.set(0.8, 4, 3.5)
        scene.add(capPt)

        // Soft green-botanical fill from left (references the aloe/leaves in the photograph)
        const botanicalFill = new THREE.DirectionalLight(0xc8e6c9, 0.5)
        botanicalFill.position.set(-4, 0, 3)
        scene.add(botanicalFill)

        /* ── Group for mouse parallax ──────────────── */
        const pivotGroup = new THREE.Group()
        scene.add(pivotGroup)

        /* ── Load Real GLB ─────────────────────────── */
        let modelMixer: THREE.AnimationMixer | null = null

        const loader = new GLTFLoader()
        loader.load(
            '/images/vedika_aloe_saffron_jar.glb',
            (gltf: { scene: THREE.Group; animations: THREE.AnimationClip[] }) => {
                const model = gltf.scene

                // Auto-center and scale the model to fit the viewport
                const box = new THREE.Box3().setFromObject(model)
                const center = box.getCenter(new THREE.Vector3())
                const size = box.getSize(new THREE.Vector3())
                const maxDim = Math.max(size.x, size.y, size.z)
                const targetSize = 3.0
                const scaleFactor = targetSize / maxDim

                model.scale.setScalar(scaleFactor)
                model.position.sub(center.multiplyScalar(scaleFactor))

                // Enhance all materials for warm editorial look
                model.traverse((node) => {
                    if ((node as THREE.Mesh).isMesh) {
                        const mesh = node as THREE.Mesh
                        mesh.castShadow = true
                        mesh.receiveShadow = true

                        const applyWarm = (mat: THREE.Material) => {
                            if (
                                mat instanceof THREE.MeshStandardMaterial ||
                                mat instanceof THREE.MeshPhysicalMaterial
                            ) {
                                mat.envMapIntensity = 1.3
                                // Slightly warm the overall color response
                                if (mat.color) {
                                    // Keep original hue — just ensure it renders nicely
                                    mat.needsUpdate = true
                                }
                            }
                        }

                        if (Array.isArray(mesh.material)) {
                            mesh.material.forEach(applyWarm)
                        } else {
                            applyWarm(mesh.material)
                        }
                    }
                })

                pivotGroup.add(model)

                // Play idle animation if any exist
                if (gltf.animations.length > 0) {
                    modelMixer = new THREE.AnimationMixer(model)
                    const action = modelMixer.clipAction(gltf.animations[0])
                    action.play()
                }
            },
            undefined,
            (_err: unknown) => {
                // Fallback: premium procedural jar matching the product
                buildProceduralJar(pivotGroup)
            }
        )

        /* ── Procedural Fallback Jar ───────────────── */
        function buildProceduralJar(parent: THREE.Group) {
            const g = new THREE.Group()

            // Amber glass body
            const bodyGeo = new THREE.CylinderGeometry(1.1, 1.05, 2.0, 64)
            const bodyMat = new THREE.MeshPhysicalMaterial({
                color: 0x7a3a10,
                roughness: 0.18,
                metalness: 0.08,
                transmission: 0.42,
                thickness: 1.1,
                transparent: true,
                opacity: 0.93,
                reflectivity: 0.85,
            })
            const body = new THREE.Mesh(bodyGeo, bodyMat)
            body.position.y = -0.1
            g.add(body)

            // Cream label
            const labelGeo = new THREE.CylinderGeometry(1.12, 1.07, 1.5, 64, 1, true, -Math.PI * 0.75, Math.PI * 1.5)
            const labelMat = new THREE.MeshStandardMaterial({
                color: 0xf5ede0,
                roughness: 0.45,
                metalness: 0.0,
                side: THREE.DoubleSide,
            })
            const label = new THREE.Mesh(labelGeo, labelMat)
            label.position.y = -0.1
            g.add(label)

            // Gold cap
            const capGeo = new THREE.CylinderGeometry(1.15, 1.15, 0.72, 64)
            const capMat = new THREE.MeshStandardMaterial({
                color: 0xd4a017,
                metalness: 0.94,
                roughness: 0.16,
            })
            const cap = new THREE.Mesh(capGeo, capMat)
            cap.position.y = 1.22
            g.add(cap)

            parent.add(g)
        }

        /* ── Ground shadow plane ───────────────────── */
        const shadowGeo = new THREE.PlaneGeometry(8, 8)
        const shadowMat = new THREE.ShadowMaterial({ opacity: 0.18 })
        const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat)
        shadowPlane.rotation.x = -Math.PI / 2
        shadowPlane.position.y = -2.0
        shadowPlane.receiveShadow = true
        scene.add(shadowPlane)

        /* ── Mouse Parallax ────────────────────────── */
        let mouseX = 0, mouseY = 0
        let tRotX = 0.04, tRotY = 0

        const onMouseMove = (e: MouseEvent) => {
            const rect = mount.getBoundingClientRect()
            if (rect.top <= window.innerHeight && rect.bottom >= 0) {
                mouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 2
                mouseY = ((e.clientY - rect.top) / rect.height - 0.5) * 2
            }
        }
        window.addEventListener('mousemove', onMouseMove)

        /* ── Resize ────────────────────────────────── */
        const onResize = () => {
            const w = mount.clientWidth
            const h = mount.clientHeight
            camera.aspect = w / h
            camera.updateProjectionMatrix()
            renderer.setSize(w, h)
        }
        window.addEventListener('resize', onResize)

        /* ── Animation Loop ────────────────────────── */
        let animId: number
        const clock = new THREE.Clock()

        const animate = () => {
            animId = requestAnimationFrame(animate)
            const delta = clock.getDelta()
            const elapsed = clock.elapsedTime

            if (modelMixer) modelMixer.update(delta)

            // Gentle idle float
            pivotGroup.position.y = Math.sin(elapsed * 0.7) * 0.035

            // Mouse-driven tilt
            tRotX = 0.04 - mouseY * 0.10
            tRotY = mouseX * 0.14

            pivotGroup.rotation.x += (tRotX - pivotGroup.rotation.x) * 0.06
            pivotGroup.rotation.y += (tRotY - pivotGroup.rotation.y) * 0.06

            renderer.render(scene, camera)
        }
        animate()

        /* ── Cleanup ───────────────────────────────── */
        return () => {
            cancelAnimationFrame(animId)
            window.removeEventListener('mousemove', onMouseMove)
            window.removeEventListener('resize', onResize)
            if (mount.contains(renderer.domElement)) {
                mount.removeChild(renderer.domElement)
            }
            renderer.dispose()
        }
    }, [])

    return (
        <div
            ref={mountRef}
            className={`w-full h-full ${className}`}
            style={{ touchAction: 'none' }}
        />
    )
}
