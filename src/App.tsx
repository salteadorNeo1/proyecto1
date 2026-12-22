import { useEffect, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { PerspectiveCamera } from "three";
import variantsData from "./data/variants.json";
import { CartSneakerThumb } from "./parts/CartSneakerThumb";
import { SneakerModel } from "./parts/SneakerModel";
import "./styles.css";

type PartId = "upper" | "sole" | "laces";
type PartColors = Record<PartId, string>;
type CartItem = {
  id: string;
  variantId: string;
  size: number;
  colors: PartColors;
  quantity: number;
};

function ResponsiveCamera() {
  const camera = useThree((state) => state.camera);
  const aspect = useThree((state) => state.size.width / state.size.height);

  useEffect(() => {
    const perspectiveCamera = camera as PerspectiveCamera;
    perspectiveCamera.fov = aspect < 1 ? 48 : 34;
    perspectiveCamera.updateProjectionMatrix();
  }, [aspect, camera]);

  return null;
}

const presets: Record<string, PartColors> = {
  classic: { upper: "#d8d2c8", sole: "#f9f8f4", laces: "#f7f4ed" },
  midnight: { upper: "#272b30", sole: "#33383d", laces: "#c4c6c7" },
  sand: { upper: "#c9ac83", sole: "#eee5d7", laces: "#f4eee3" },
  racer: { upper: "#e8e8e4", sole: "#d9e5e9", laces: "#315f7b" },
};

const colorOptions = [
  { name: "Niebla", value: "#d8d2c8" },
  { name: "Tiza", value: "#f5f3ed" },
  { name: "Grafito", value: "#33383d" },
  { name: "Marino", value: "#315f7b" },
  { name: "Oliva", value: "#747c65" },
  { name: "Terracota", value: "#bd7357" },
  { name: "Arena", value: "#c9ac83" },
  { name: "Lavanda", value: "#aaa0b5" },
];

const parts: { id: PartId; label: string; detail: string }[] = [
  { id: "upper", label: "Upper", detail: "Malla técnica" },
  { id: "sole", label: "Suela", detail: "Goma ligera" },
  { id: "laces", label: "Cordones", detail: "Algodón reciclado" },
];

const sizes = [38, 39, 40, 41, 42, 43, 44, 45];
const price = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: variantsData.currency,
  maximumFractionDigits: 0,
});

function getVariant(variantId: string) {
  return (
    variantsData.variants.find((variant) => variant.id === variantId) ??
    variantsData.variants[0]
  );
}

export default function App() {
  const [variantId, setVariantId] = useState("classic");
  const [selectedPart, setSelectedPart] = useState<PartId>("upper");
  const [colors, setColors] = useState<PartColors>(presets.classic);
  const [size, setSize] = useState(42);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartLoaded, setCartLoaded] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [cartNotice, setCartNotice] = useState("");
  const selectedVariant = getVariant(variantId);
  const cartCount = cartItems.reduce((count, item) => count + item.quantity, 0);
  const cartTotal = cartItems.reduce(
    (total, item) =>
      total + getVariant(item.variantId).priceEur * item.quantity,
    0,
  );

  useEffect(() => {
    let active = true;
    fetch("/api/cart")
      .then((response) => {
        if (!response.ok) throw new Error("No se pudo cargar la bolsa");
        return response.json() as Promise<CartItem[]>;
      })
      .then((items) => {
        if (!active) return;
        setCartItems(items);
        setCartLoaded(true);
      })
      .catch(() => {
        if (!active) return;
        setCartNotice("No se pudo conectar con la base de datos");
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!cartLoaded) return;
    fetch("/api/cart", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cartItems),
    }).catch(() => setCartNotice("No se pudo guardar la bolsa"));
  }, [cartItems, cartLoaded]);

  useEffect(() => {
    if (!cartNotice) return undefined;
    const timeout = window.setTimeout(() => setCartNotice(""), 2600);
    return () => window.clearTimeout(timeout);
  }, [cartNotice]);

  function chooseVariant(id: string) {
    setVariantId(id);
    setColors(presets[id]);
  }

  function resetDesign() {
    setVariantId("classic");
    setSelectedPart("upper");
    setColors(presets.classic);
    setSize(42);
    setEditingItemId(null);
  }

  function updateColor(color: string) {
    setColors((current) => ({ ...current, [selectedPart]: color }));
  }

  function addOrUpdateCartItem() {
    if (editingItemId) {
      setCartItems((current) =>
        current.map((item) =>
          item.id === editingItemId
            ? { ...item, variantId, size, colors: { ...colors } }
            : item,
        ),
      );
      setEditingItemId(null);
      setCartNotice("Diseño actualizado en tu bolsa");
    } else {
      setCartItems((current) => [
        ...current,
        {
          id: `${Date.now()}-${current.length}`,
          variantId,
          size,
          colors: { ...colors },
          quantity: 1,
        },
      ]);
      setCartNotice("Diseño añadido a tu bolsa");
    }
    setCartOpen(true);
  }

  function updateQuantity(itemId: string, change: number) {
    setCartItems((current) =>
      current.map((item) =>
        item.id === itemId
          ? { ...item, quantity: Math.max(1, item.quantity + change) }
          : item,
      ),
    );
  }

  function removeCartItem(itemId: string) {
    setCartItems((current) => current.filter((item) => item.id !== itemId));
    if (editingItemId === itemId) setEditingItemId(null);
    setCartNotice("Artículo eliminado de la bolsa");
  }

  function editCartItem(item: CartItem) {
    setVariantId(item.variantId);
    setSize(item.size);
    setColors({ ...item.colors });
    setSelectedPart("upper");
    setEditingItemId(item.id);
    setCartOpen(false);
    setCartNotice("Edita el diseño y guarda los cambios");
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a
          className="wordmark"
          href="#inicio"
          aria-label="CustomSneakers, inicio"
        >
          <span className="brand-mark" aria-hidden="true">
            C
          </span>
          <span>
            custom<span className="wordmark-light">sneakers</span>
          </span>
        </a>
        <div className="topbar-center">DISEÑA ALGO TUYO</div>
        <button
          className="bag-button"
          type="button"
          aria-label={`Abrir bolsa, ${cartCount} ${cartCount === 1 ? "artículo" : "artículos"}`}
          aria-expanded={cartOpen}
          onClick={() => setCartOpen(true)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 8h14l1 13H4L5 8Z" />
            <path d="M9 9V6a3 3 0 0 1 6 0v3" />
          </svg>
          <span>Bolsa</span>
          <span className="bag-count">{cartCount}</span>
        </button>
      </header>

      <div className="customizer-layout">
        <aside className="design-panel">
          <div className="panel-heading">
            <div className="eyebrow">TU DISEÑO · 01</div>
            <h1>Hazla tuya.</h1>
            <p>Un clásico diario, con tu propia combinación.</p>
          </div>

          <section
            className="control-section model-section"
            aria-labelledby="model-title"
          >
            <div className="section-heading">
              <div>
                <span className="step-number">01</span>
                <h2 id="model-title">Elige el modelo</h2>
              </div>
              <span className="section-note">4 estilos</span>
            </div>
            <div className="model-list">
              {variantsData.variants.map((variant) => (
                <button
                  className={`model-option${variant.id === variantId ? " is-selected" : ""}`}
                  key={variant.id}
                  onClick={() => chooseVariant(variant.id)}
                  type="button"
                  aria-pressed={variant.id === variantId}
                >
                  <span
                    className={`model-swatch swatch-${variant.id}`}
                    aria-hidden="true"
                  />
                  <span className="model-name">
                    {variant.name}
                    <small>
                      {variant.id === "racer"
                        ? "Rendimiento"
                        : variant.id === "midnight"
                          ? "Urbano"
                          : variant.id === "sand"
                            ? "Natural"
                            : "Esencial"}
                    </small>
                  </span>
                  <span className="model-check" aria-hidden="true">
                    ✓
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section
            className="control-section color-section"
            aria-labelledby="color-title"
          >
            <div className="section-heading">
              <div>
                <span className="step-number">02</span>
                <h2 id="color-title">Personaliza el color</h2>
              </div>
              <span className="section-note">
                {colors[selectedPart].toUpperCase()}
              </span>
            </div>
            <div
              className="part-selector"
              role="group"
              aria-label="Pieza que quieres personalizar"
            >
              {parts.map((part) => (
                <button
                  className={`part-option${selectedPart === part.id ? " is-active" : ""}`}
                  key={part.id}
                  onClick={() => setSelectedPart(part.id)}
                  type="button"
                  aria-pressed={selectedPart === part.id}
                >
                  <span className="part-label">{part.label}</span>
                  <span className="part-detail">{part.detail}</span>
                  <span
                    className="part-color"
                    style={{ backgroundColor: colors[part.id] }}
                  />
                </button>
              ))}
            </div>
            <div
              className="color-swatches"
              role="group"
              aria-label={`Colores para ${parts.find((part) => part.id === selectedPart)?.label}`}
            >
              {colorOptions.map((option) => (
                <button
                  aria-label={option.name}
                  aria-pressed={
                    colors[selectedPart].toLowerCase() === option.value
                  }
                  className={`color-swatch${colors[selectedPart].toLowerCase() === option.value ? " is-chosen" : ""}`}
                  key={option.value}
                  onClick={() => updateColor(option.value)}
                  style={
                    { "--swatch-color": option.value } as React.CSSProperties
                  }
                  title={option.name}
                  type="button"
                />
              ))}
            </div>
          </section>

          <section
            className="control-section size-section"
            aria-labelledby="size-title"
          >
            <div className="section-heading">
              <div>
                <span className="step-number">03</span>
                <h2 id="size-title">Selecciona tu talla</h2>
              </div>
              <span className="size-guide-label">EU</span>
            </div>
            <div className="size-list" role="group" aria-label="Tallas EU">
              {sizes.map((item) => (
                <button
                  aria-pressed={size === item}
                  className={`size-option${size === item ? " is-selected" : ""}`}
                  key={item}
                  onClick={() => setSize(item)}
                  type="button"
                >
                  {item}
                </button>
              ))}
            </div>
          </section>

          <div className="panel-bottom">
            <div className="price-line">
              <span>{editingItemId ? "Actualiza tu diseño" : "Tu diseño"}</span>
              <strong>{price.format(selectedVariant.priceEur)}</strong>
            </div>
            <button
              className="add-button"
              onClick={addOrUpdateCartItem}
              type="button"
            >
              {editingItemId ? "Guardar cambios" : "Añadir a la bolsa"}
              <span aria-hidden="true">→</span>
            </button>
            <div className="delivery-note">
              <span className="delivery-dot" /> Envío gratuito · Hecha para ti
              en 2–3 semanas
            </div>
          </div>
        </aside>

        <section
          className="studio"
          aria-label="Vista previa 3D de tu zapatilla"
        >
          <div className="studio-topline">
            <div className="studio-label">
              <span className="live-dot" /> VISTA EN TIEMPO REAL
            </div>
            <button
              className="reset-button"
              onClick={resetDesign}
              type="button"
            >
              <span aria-hidden="true">↺</span> Reiniciar diseño
            </button>
          </div>
          <div className="studio-canvas">
            <div className="canvas-caption">
              <span>01 / 01</span>
              <span>
                {selectedVariant.name.toUpperCase()} · TALLA {size}
              </span>
            </div>
            <Canvas
              camera={{ position: [300, 190, 330], fov: 34 }}
              dpr={[1, 1.75]}
              shadows
            >
              <ResponsiveCamera />
              <color attach="background" args={["#e9ebeb"]} />
              <ambientLight intensity={1.15} />
              <hemisphereLight args={["#ffffff", "#b2b5b2", 1.55]} />
              <directionalLight
                castShadow
                position={[160, 260, 150]}
                intensity={2.2}
                shadow-mapSize={[1024, 1024]}
              />
              <directionalLight
                position={[-180, 130, -120]}
                intensity={0.65}
                color="#dce6ee"
              />
              <SneakerModel colors={colors} />
              <mesh
                position={[0, -3, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
                receiveShadow
              >
                <planeGeometry args={[1000, 1000]} />
                <shadowMaterial transparent opacity={0.14} />
              </mesh>
              <OrbitControls
                target={[0, 55, 0]}
                minDistance={220}
                maxDistance={700}
                maxPolarAngle={Math.PI * 0.94}
              />
            </Canvas>
            <div className="drag-hint">
              <span className="drag-icon">↔</span> Arrastra para girar · Inclina
              para ver la suela
            </div>
          </div>
          <div className="studio-footer">
            <div>
              <span className="footer-icon">✳</span>
              <span>
                <strong>Diseñada para durar</strong>
                <small>Materiales seleccionados con cuidado</small>
              </span>
            </div>
            <div>
              <span className="footer-icon">⌁</span>
              <span>
                <strong>Tu combinación, única</strong>
                <small>Fabricada bajo pedido en Europa</small>
              </span>
            </div>
            <small className="asset-credit">
              Modelo 3D: “Running Shoe” por{" "}
              <a
                href="https://vinish.dev/free-3d-models/shoes"
                target="_blank"
                rel="noreferrer"
              >
                vinish.dev
              </a>{" "}
              · CC BY 4.0 · recoloreado
            </small>
          </div>
        </section>
      </div>

      {cartNotice && (
        <div className="cart-toast" role="status">
          {cartNotice}
        </div>
      )}

      {cartOpen && (
        <div className="cart-layer">
          <button
            className="cart-backdrop"
            onClick={() => setCartOpen(false)}
            type="button"
            aria-label="Cerrar bolsa"
          />
          <aside
            className="cart-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-title"
          >
            <header className="cart-header">
              <div>
                <span className="eyebrow">TU SELECCIÓN</span>
                <h2 id="cart-title">
                  Tu bolsa <span>({cartCount})</span>
                </h2>
              </div>
              <button
                className="cart-close"
                onClick={() => setCartOpen(false)}
                type="button"
                aria-label="Cerrar bolsa"
              >
                ×
              </button>
            </header>

            {cartItems.length === 0 ? (
              <div className="cart-empty">
                <span className="empty-bag-icon">⌑</span>
                <h3>Tu bolsa está vacía</h3>
                <p>Diseña una zapatilla y guárdala aquí.</p>
                <button
                  className="cart-continue"
                  onClick={() => setCartOpen(false)}
                  type="button"
                >
                  Seguir diseñando
                </button>
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {cartItems.map((item) => {
                    const variant = getVariant(item.variantId);
                    return (
                      <article className="cart-item" key={item.id}>
                        <CartSneakerThumb colors={item.colors} />
                        <div className="cart-item-content">
                          <div className="cart-item-title">
                            <div>
                              <strong>CustomSneakers {variant.name}</strong>
                              <span>Talla EU {item.size}</span>
                            </div>
                            <strong>
                              {price.format(variant.priceEur * item.quantity)}
                            </strong>
                          </div>
                          <div
                            className="cart-item-colors"
                            aria-label="Colores del diseño"
                          >
                            {parts.map((part) => (
                              <span
                                key={part.id}
                                title={`${part.label}: ${item.colors[part.id]}`}
                                style={{
                                  backgroundColor: item.colors[part.id],
                                }}
                              />
                            ))}
                          </div>
                          <div className="cart-item-actions">
                            <div
                              className="quantity-control"
                              aria-label={`Cantidad: ${item.quantity}`}
                            >
                              <button
                                onClick={() => updateQuantity(item.id, -1)}
                                type="button"
                                aria-label="Reducir cantidad"
                                disabled={item.quantity <= 1}
                              >
                                −
                              </button>
                              <span>{item.quantity}</span>
                              <button
                                onClick={() => updateQuantity(item.id, 1)}
                                type="button"
                                aria-label="Aumentar cantidad"
                              >
                                +
                              </button>
                            </div>
                            <button
                              className="edit-item-button"
                              onClick={() => editCartItem(item)}
                              type="button"
                            >
                              Editar diseño
                            </button>
                            <button
                              className="remove-item-button"
                              onClick={() => removeCartItem(item.id)}
                              type="button"
                              aria-label={`Eliminar ${variant.name} de la bolsa`}
                            >
                              Eliminar
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
                <footer className="cart-summary">
                  <div className="cart-subtotal">
                    <span>Subtotal</span>
                    <strong>{price.format(cartTotal)}</strong>
                  </div>
                  <p>
                    Envío gratuito · Los impuestos se calculan al finalizar.
                  </p>
                  <button
                    className="cart-continue"
                    onClick={() => setCartOpen(false)}
                    type="button"
                  >
                    Seguir diseñando
                  </button>
                </footer>
              </>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}
