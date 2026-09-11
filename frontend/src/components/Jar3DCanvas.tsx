import React, { useEffect, useRef } from 'react'
import * as THREE from 'three'

interface Jar3DCanvasProps {
    className?: string
}

function createJarLabelTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 512
    const ctx = canvas.getContext('2d')
    if (!ctx) return new THREE.CanvasTexture(canvas)

    // Clean warm ivory label background
    ctx.fillStyle = '#FAF5EE'
    ctx.fillRect(0, 0, 1024, 512)

    // Delicate double gold foil border
    ctx.strokeStyle = '#C69745'
    ctx.lineWidth = 5
    ctx.strokeRect(20, 20, 984, 472)
    ctx.lineWidth = 1.5
    ctx.strokeRect(32, 32, 960, 448)

    // Ornamental saffron flower motif top
    ctx.fillStyle = '#87322A'
    ctx.font = '26px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('✦   PURE AYURVEDA   ✦', 512, 110)

    // Brand wordmark VEDIKA
    ctx.fillStyle = '#191614'
    ctx.font = 'bold 76px "Cormorant Garamond", Georgia, serif'
    ctx.fillText('VEDIKA', 512, 195)

    // Accent rule
    ctx.strokeStyle = '#C69745'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(380, 225)
    ctx.lineTo(644, 225)
    ctx.stroke()

    // Product Title
    ctx.fillStyle = '#87322A'
    ctx.font = '600 48px "Cormorant Garamond", Georgia, serif'
    ctx.fillText('ALOE VERA SAFFRON GEL', 512, 290)

    // Description text
    ctx.fillStyle = '#4A3420'
    ctx.font = '300 24px Georgia, serif'
    ctx.fillText('Pure Natural Nourishment • Small Batch Alchemy', 512, 350)

    // Footer badge
    ctx.fillStyle = '#A87528'
    ctx.font = 'bold 20px sans-serif'
    ctx.fillText('MADE IN INDIA  •  110 GM  •  ZERO PARABENS', 512, 420)

    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.needsUpdate = true
    return texture
}

function createShadowTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 512
    const ctx = canvas.getContext('2d')
    if (!ctx) return new THREE.CanvasTexture(canvas)

    const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 240)
    grad.addColorStop(0, 'rgba(80, 45, 15, 0.45)')
    grad.addColorStop(0.3, 'rgba(120, 75, 25, 0.25)')
    grad.addColorStop(0.7, 'rgba(160, 110, 40, 0.08)')
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)')

    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 512, 512)

    const texture = new THREE.CanvasTexture(canvas)
    texture.needsUpdate = true
    return texture
}

export const Jar3DCanvas: React.FC<Jar3DCanvasProps> = ({ className = '' }) => {
    const mountRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const mount = mountRef.current
        if (!mount) return

        const width = mount.clientWidth || 500
        const height = mount.clientHeight || 500

        // Scene, Camera, Renderer
        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100)
        camera.position.set(0, 0.5, 9.5)

        const renderer = new THREE.WebGLRenderer({
            alpha: true,
            antialias: true,
            powerPreference: 'high-performance',
        })
        renderer.setSize(width, height)
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
        renderer.toneMapping = THREE.ACESFilmicToneMapping
        renderer.toneMappingExposure = 1.2
        mount.appendChild(renderer.domElement)

        // Lighting
        const ambientLight = new THREE.AmbientLight(0xfff7ed, 1.8)
        scene.add(ambientLight)

        // Key light (soft warm top-front)
        const keyLight = new THREE.DirectionalLight(0xffffff, 2.8)
        keyLight.position.set(4, 7, 6)
        scene.add(keyLight)

        // Golden rim light from back-left
        const rimLight = new THREE.DirectionalLight(0xf59e0b, 2.2)
        rimLight.position.set(-6, 3, -4)
        scene.add(rimLight)

        // Soft fill from below
        const fillLight = new THREE.DirectionalLight(0xfef3c7, 1.2)
        fillLight.position.set(0, -4, 4)
        scene.add(fillLight)

        // Cap specular highlight
        const capHighlight = new THREE.PointLight(0xfffbeb, 2.0, 10)
        capHighlight.position.set(0, 4, 3)
        scene.add(capHighlight)

        // Group containing the entire cosmetic jar
        const jarGroup = new THREE.Group()
        scene.add(jarGroup)

        // 1. Amber glass jar body
        const jarGeo = new THREE.CylinderGeometry(2.2, 2.1, 2.4, 64)
        const jarMat = new THREE.MeshPhysicalMaterial({
            color: 0x92400e,
            roughness: 0.18,
            metalness: 0.08,
            transmission: 0.45,
            thickness: 1.2,
            transparent: true,
            opacity: 0.94,
            reflectivity: 0.8,
        })
        const jarBody = new THREE.Mesh(jarGeo, jarMat)
        jarBody.position.y = -0.2
        jarGroup.add(jarBody)

        // 2. Inner golden saffron gel
        const gelGeo = new THREE.CylinderGeometry(2.0, 1.9, 2.0, 32)
        const gelMat = new THREE.MeshStandardMaterial({
            color: 0xb45309,
            roughness: 0.3,
            metalness: 0.1,
            transparent: true,
            opacity: 0.8,
        })
        const gel = new THREE.Mesh(gelGeo, gelMat)
        gel.position.y = -0.2
        jarGroup.add(gel)

        // 3. Jar Label with Vedika branding
        const labelTexture = createJarLabelTexture()
        const labelGeo = new THREE.CylinderGeometry(2.22, 2.12, 1.8, 64, 1, true, -Math.PI * 0.72, Math.PI * 1.44)
        const labelMat = new THREE.MeshStandardMaterial({
            map: labelTexture,
            roughness: 0.4,
            metalness: 0.05,
            side: THREE.DoubleSide,
        })
        const labelMesh = new THREE.Mesh(labelGeo, labelMat)
        labelMesh.position.y = -0.2
        jarGroup.add(labelMesh)

        // 4. Luxury Golden Brass Screw Cap
        const capGeo = new THREE.CylinderGeometry(2.28, 2.28, 0.85, 64)
        const capMat = new THREE.MeshStandardMaterial({
            color: 0xdfa037,
            metalness: 0.94,
            roughness: 0.22,
        })
        const cap = new THREE.Mesh(capGeo, capMat)
        cap.position.y = 1.35
        jarGroup.add(cap)

        // Cap top subtle beveled lip
        const capTopGeo = new THREE.CylinderGeometry(2.24, 2.28, 0.12, 64)
        const capTop = new THREE.Mesh(capTopGeo, capMat)
        capTop.position.y = 1.8
        jarGroup.add(capTop)

        // 5. Ambient Ground Shadow Disc
        const shadowTexture = createShadowTexture()
        const shadowGeo = new THREE.PlaneGeometry(7.5, 7.5)
        const shadowMat = new THREE.MeshBasicMaterial({
            map: shadowTexture,
            transparent: true,
            opacity: 0.7,
            depthWrite: false,
        })
        const shadow = new THREE.Mesh(shadowGeo, shadowMat)
        shadow.rotation.x = -Math.PI / 2
        shadow.position.y = -1.55
        scene.add(shadow)

        // Mouse Parallax & Scroll Integration
        let mouseX = 0
        let mouseY = 0
        let targetRotX = 0.08
        let targetRotY = 0

        const handleMouseMove = (e: MouseEvent) => {
            const rect = mount.getBoundingClientRect()
            if (rect.top <= window.innerHeight && rect.bottom >= 0) {
                mouseX = ((e.clientX - (rect.left + rect.width / 2)) / rect.width) * 2
                mouseY = ((e.clientY - (rect.top + rect.height / 2)) / rect.height) * 2
            }
        }
        window.addEventListener('mousemove', handleMouseMove)

        // Responsive Resize
        const handleResize = () => {
            if (!mount) return
            const w = mount.clientWidth
            const h = mount.clientHeight
            camera.aspect = w / h
            camera.updateProjectionMatrix()
            renderer.setSize(w, h)
        }
        window.addEventListener('resize', handleResize)

        // Animation Loop
        let animId: number
        let clock = new THREE.Clock()

        const animate = () => {
            animId = requestAnimationFrame(animate)
            const elapsedTime = clock.getElapsedTime()

            // Calculate scroll progress relative to hero section
            const scrollY = window.scrollY
            const maxScroll = Math.max(1, window.innerHeight * 1.5)
            const scrollProg = Math.min(1.2, scrollY / maxScroll)

            // Scroll 3D transforms: jar rotates smoothly and travels downward
            const scrollRotY = scrollProg * Math.PI * 1.6
            const scrollRotX = Math.sin(scrollProg * Math.PI) * 0.25
            const scrollPosY = -scrollProg * 3.2
            const scrollPosZ = -scrollProg * 1.5

            // Mouse tilt targets
            targetRotX = 0.06 - mouseY * 0.22 + scrollRotX
            targetRotY = mouseX * 0.35 + scrollRotY

            // Smooth damping
            jarGroup.rotation.x += (targetRotX - jarGroup.rotation.x) * 0.08
            jarGroup.rotation.y += (targetRotY - jarGroup.rotation.y) * 0.08
            jarGroup.position.y += (scrollPosY + Math.sin(elapsedTime * 1.5) * 0.06 - jarGroup.position.y) * 0.08
            jarGroup.position.z += (scrollPosZ - jarGroup.position.z) * 0.08

            // Shadow tracks with jar
            shadow.position.y = -1.55 + scrollPosY * 0.5
            shadow.scale.setScalar(1 + scrollProg * 0.4)
            shadowMat.opacity = Math.max(0.2, 0.7 - scrollProg * 0.4)

            renderer.render(scene, camera)
        }
        animate()

        return () => {
            cancelAnimationFrame(animId)
            window.removeEventListener('mousemove', handleMouseMove)
            window.removeEventListener('resize', handleResize)
            if (mount.contains(renderer.domElement)) {
                mount.removeChild(renderer.domElement)
            }
            renderer.dispose()
            jarGeo.dispose()
            jarMat.dispose()
            gelGeo.dispose()
            gelMat.dispose()
            labelGeo.dispose()
            labelMat.dispose()
            capGeo.dispose()
            capTopGeo.dispose()
            capMat.dispose()
            shadowGeo.dispose()
            shadowMat.dispose()
            labelTexture.dispose()
            shadowTexture.dispose()
        }
    }, [])

    return (
        <div
            ref={mountRef}
            className={`w-full h-full flex items-center justify-center ${className}`}
            style={{ touchAction: 'none' }}
        />
    )
}
