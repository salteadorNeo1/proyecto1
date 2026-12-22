import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { SneakerModel } from './SneakerModel';

type CartSneakerThumbProps = {
  colors: { upper: string; sole: string; laces: string };
};

export function CartSneakerThumb({ colors }: CartSneakerThumbProps) {
  return (
    <div className="cart-item-art" aria-label="Vista previa de la zapatilla personalizada">
      <Canvas camera={{ position: [300, 160, 300], fov: 45 }} dpr={1}>
        <color attach="background" args={['#f0f0ec']} />
        <ambientLight intensity={1.4} />
        <hemisphereLight args={['#ffffff', '#b6b9b3', 1.1]} />
        <directionalLight position={[180, 240, 180]} intensity={1.7} />
        <Suspense fallback={null}>
          <group scale={1.5}>
            <SneakerModel colors={colors} />
          </group>
        </Suspense>
      </Canvas>
    </div>
  );
}
