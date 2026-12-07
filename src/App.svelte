<script>
  import { onMount } from "svelte";
  import {
    Volume2,
    VolumeX,
    Maximize,
    Minimize,
    Plane,
    UserRound,
    CalendarDays,
    ChevronDown,
    ChevronRight,
    ChevronLeft,
    X,
    ShoppingBag,
    DoorOpen,
    Trash2,
    CheckCircle2,
    Footprints,
    Move,
    ArrowRight,
    Compass,
    PlaneLanding,
    Rotate3d,
    UsersRound,
  } from "@lucide/svelte";
  import { sound, chime, say } from "./sound.js";
  import { items } from "./catalog.js";
  let stage = $state("cabin"),
    name = $state(""),
    age = $state(),
    gender = $state(""),
    audio = $state(false),
    full = $state(false);
  let canvas,
    timer,
    drag,
    unavailable = $state(false);
  let focus = $state(null),
    pan = $state(-0.6),
    walk = $state(9.6),
    turn = $state(0),
    tilt = $state(0);
  let modal = $state(""),
    cart = $state([]),
    signed = $state(false),
    order = $state([]),
    paid = $state(false);
  let item = $derived(items[focus]),
    total = $derived(cart.reduce((s, i) => s + items[i].price, 0));
  let greeting = $derived(
    "Welcome to our shop, " +
      (name.trim() || "traveler") +
      "! Discover our collection of antique timepieces and French porcelain.",
  );
  const farewell =
    "Bye bye! Thank you for visiting Aurelia. Have a wonderful flight!";
  onMount(() => {
    let dispose,
      alive = true;
    import("./world.js")
      .then(({ world }) => {
        if (alive)
          dispose = world(
            canvas,
            () => ({ stage, focus, turn, pan, walk, tilt }),
            select,
          );
      })
      .catch(() => (unavailable = true));
    return () => {
      alive = false;
      dispose?.();
      clearTimeout(timer);
      sound(false);
    };
  });
  function toggle() {
    audio = !audio;
    sound(audio, stage === "cabin" || stage === "landing");
    if (audio) {
      chime(523, 659);
      if (stage === "welcome") say(greeting);
    }
  }
  function go(next) {
    clearTimeout(timer);
    stage = next;
    modal = "";
    if (audio) sound(true, ["cabin", "landing"].includes(stage));
    if (next === "landing") {
      chime(659, 523);
      timer = setTimeout(() => go("terminal"), 4800);
    }
    if (next === "opening") {
      chime(784, 988, 1318);
      timer = setTimeout(() => go("welcome"), 1550);
    }
    if (next === "welcome" && audio) say(greeting);
    if (next === "bye" && audio) say(farewell);
    if (next === "browse") {
      window.speechSynthesis?.cancel();
      focus = null;
      pan = -0.6;
      walk = 9.6;
      tilt = 0;
    }
    if (next === "cashier") modal = "bag";
  }
  function select(i) {
    focus = (i + 3) % 3;
    turn = 0;
  }
  function move(dx, dz) {
    if (stage === "terminal" && dz > 0) return go("door");
    if (stage === "door" && dz < 0) return go("terminal");
    if (stage !== "browse") return;
    if (focus !== null) {
      if (dx) select(focus + Math.sign(dx));
      if (dz < 0) go("browse");
      return;
    }
    pan = Math.max(-4.3, Math.min(4.6, pan + dx));
    walk = Math.max(5.8, Math.min(10, walk - dz));
    tilt = (walk - 9.6) * 0.17;
    if (pan > 3.3 && walk < 8) return go("cashier");
    if (walk <= 6.75)
      select(Math.max(0, Math.min(2, Math.round((pan + 1.1) / 2.85))));
  }
  function key(e) {
    if (e.key === "Escape") {
      if (modal) close();
      else if (focus !== null) go("browse");
      return;
    }
    if (modal || stage === "cabin") return;
    const k = e.key.toLowerCase();
    if (
      [
        "arrowleft",
        "a",
        "arrowright",
        "d",
        "arrowup",
        "w",
        "arrowdown",
        "s",
      ].includes(k)
    ) {
      e.preventDefault();
      move(
        ["arrowleft", "a"].includes(k)
          ? -0.42
          : ["arrowright", "d"].includes(k)
            ? 0.42
            : 0,
        ["arrowup", "w"].includes(k)
          ? 0.55
          : ["arrowdown", "s"].includes(k)
            ? -0.55
            : 0,
      );
    }
  }
  function start(e) {
    drag = [e.clientX, e.clientY];
    canvas.setPointerCapture(e.pointerId);
  }
  function slide(e) {
    if (!drag || modal) return;
    const dx = drag[0] - e.clientX,
      dy = drag[1] - e.clientY;
    if (focus !== null) {
      turn -= dx * 0.015;
      if (dy < -30) go("browse");
    } else move((dx * 10) / innerWidth, (dy * 9) / innerHeight);
    drag = [e.clientX, e.clientY];
  }
  function close() {
    if (modal === "receipt") return go("bye");
    modal = "";
    if (stage === "cashier") go("browse");
  }
  function add() {
    if (!cart.includes(focus)) cart = [...cart, focus];
    chime(660, 880);
    modal = "bag";
  }
  function pay() {
    order = [...cart];
    cart = [];
    modal = "receipt";
    paid = true;
    chime(523, 659, 784, 1046);
  }
  function exit() {
    if (cart.length) go("cashier");
    else go("bye");
  }
  function restart() {
    name = "";
    gender = "";
    age = undefined;
    order = [];
    paid = false;
    signed = false;
    focus = null;
    window.speechSynthesis?.cancel();
    go("cabin");
  }
</script>

<svelte:window onkeydown={key} />
<svelte:document
  onfullscreenchange={() => (full = !!document.fullscreenElement)}
/>
<main
  class:boarding={stage === "cabin"}
  class:shopping={stage === "browse"}
  style:--back={"url(/" +
    (["cabin", "terminal", "landing"].includes(stage)
      ? stage
      : stage === "door"
        ? "terminal"
        : "shop") +
    ".webp)"}
>
  <canvas
    bind:this={canvas}
    onpointerdown={start}
    onpointermove={slide}
    onlostpointercapture={() => (drag = null)}
    aria-label="First-person journey"
  ></canvas>
  <header>
    <div class="brand">
      <Compass size={40} strokeWidth={1.15} />
      <div>AURELIA<small>ANTIQUES</small></div>
    </div>
    <nav>
      {#if stage === "browse"}<button onclick={exit}>
          <DoorOpen size={18} /> Exit
        </button><button onclick={() => (modal = "bag")}>
          <ShoppingBag size={18} />
          {cart.length}
        </button>{/if}
      <button
        aria-label={audio ? "Mute sound" : "Enable sound"}
        onclick={toggle}
      >
        {#if audio}<Volume2 />{:else}<VolumeX />{/if}
      </button>
      {#if document.fullscreenEnabled}<button
          aria-label="Toggle fullscreen"
          onclick={() =>
            full
              ? document.exitFullscreen()
              : document.documentElement.requestFullscreen()}
        >
          {#if full}<Minimize />{:else}<Maximize />{/if}
        </button>{/if}
    </nav>
  </header>
  {#if stage === "cabin"}
    <section class="ticket">
      <form
        onsubmit={(e) => {
          e.preventDefault();
          go("landing");
        }}
      >
        <div class="eyebrow">
          <Plane size={21} fill="currentColor" /> Boarding pass <i></i>
        </div>
        <h1>Welcome aboard</h1>
        <p>Enter your details to begin your journey.</p>
        <label>
          Full name<span>
            <UserRound /><input
              required
              maxlength="40"
              pattern=".*\S.*"
              placeholder="Enter your name"
              autocomplete="given-name"
              bind:value={name}
            />
          </span>
        </label>
        <div class="pair">
          <label>
            Gender<span>
              <UsersRound /><select
                required
                bind:value={gender}
                class:blank={!gender}
              >
                <option value="" disabled>Select</option><option>
                  Female
                </option><option>Male</option><option>
                  Non-binary
                </option><option>Prefer not to say</option>
              </select><ChevronDown />
            </span>
          </label>
          <label>
            Age<span>
              <CalendarDays /><input
                required
                type="number"
                min="1"
                max="120"
                placeholder="Age"
                bind:value={age}
              />
            </span>
          </label>
        </div>
        <button class="primary">Begin journey <ArrowRight size={20} /></button>
      </form>
      <div class="stub">
        <div><small>Flight</small>AU 247</div>
        <div><small>Class</small>First</div>
        <div><small>Seat</small>1A</div>
        <div class="barcode"></div>
      </div>
    </section>
    <div class="flight">
      <Plane size={24} fill="currentColor" /><span></span>In flight
    </div>
  {:else if stage === "landing"}
    <div class="dock">
      <h2><PlaneLanding /> Arriving at Aurelia International</h2>
      <button onclick={() => go("terminal")}>
        Skip landing <ChevronRight />
      </button>
    </div>
  {:else if stage === "terminal" || stage === "door"}
    <div class="dock">
      <button
        class="gold"
        onclick={() => go(stage === "terminal" ? "door" : "opening")}
      >
        {#if stage === "terminal"}<Footprints /> Walk to shop{:else}<DoorOpen /> Open
          door{/if}
      </button>
    </div>
  {:else if stage === "welcome" || stage === "bye"}
    <section class="speech">
      <div class="eyebrow">Amara · Shopkeeper</div>
      <h2>{stage === "welcome" ? greeting : farewell}</h2>
      {#if stage === "welcome"}<button
          class="primary"
          onclick={() => go("browse")}
        >
          Explore collection <ArrowRight />
        </button>
      {:else}<button class="primary" onclick={restart}>
          Fly again
        </button>{#if paid}<button
            class="link"
            onclick={() => (modal = "receipt")}
          >
            Order status
          </button>{/if}{/if}
    </section>
  {:else if stage === "browse"}
    <div class="dock">
      {#if unavailable}<p>
          3D is unavailable. Use the controls to browse.
        </p>{/if}
      {#if focus === null}
        <p><Move size={17} /> Drag or use WASD / arrow keys to move</p>
        <div class="choices">
          {#each items as product, i (product.name)}<button
              onclick={() => select(i)}
            >
              {product.name}
            </button>{/each}<button class="gold" onclick={() => go("cashier")}>
            Cashier
          </button>
        </div>
      {:else}
        <div class="choices">
          <button
            aria-label="Previous antique"
            onclick={() => select(focus - 1)}
          >
            <ChevronLeft />
          </button>
          <h2>{item.name}</h2>
          <button aria-label="Next antique" onclick={() => select(focus + 1)}>
            <ChevronRight />
          </button>
        </div>
        <p>{item.summary}</p>
        <div class="choices">
          <button onclick={() => go("browse")}>Step back</button><button
            class="gold"
            onclick={() => (modal = "details")}
          >
            View details
          </button>
        </div>
      {/if}
    </div>
    {#if focus !== null}<div class="rotate">
        <Rotate3d size={18} /> Drag to rotate
      </div>{/if}
  {/if}
  {#if modal}
    <div class="shade">
      <div role="dialog" aria-modal="true" aria-label={modal} class="sheet">
        <button
          class="close"
          aria-label="Close"
          onclick={modal === "receipt" ? () => go("bye") : close}
        >
          <X />
        </button>
        {#if modal === "details"}
          <div class="eyebrow">Aurelia collection</div>
          <h2>{item.name}</h2>
          <p>{item.detail}</p>
          <dl>
            <dt>Origin</dt>
            <dd>{item.origin}</dd>
            <dt>Year</dt>
            <dd>c. {item.year}</dd>
            <dt>Materials</dt>
            <dd>{item.material}</dd>
            <dt>Size</dt>
            <dd>{item.size}</dd>
          </dl>
          <button
            class="primary"
            onclick={() => (signed ? add() : (modal = "login"))}
          >
            {cart.includes(focus)
              ? "View cart"
              : "Add to cart · $" + item.price}
          </button>
        {:else if modal === "login"}
          <h2>Log in to continue</h2>
          <p>This is a demo. No password is needed.</p>
          <button
            class="primary"
            onclick={() => {
              signed = true;
              add();
            }}
          >
            Log in as {name}
          </button><button
            class="link"
            onclick={() => {
              signed = true;
              add();
            }}
          >
            Skip and continue as guest
          </button>
        {:else if modal === "bag" || modal === "pay"}
          <h2>{modal === "bag" ? "Your cart" : "Demo payment"}</h2>
          {#each cart as i (i)}<div class="line">
              {items[i].name}<b>
                ${items[i].price}
              </b>{#if modal === "bag"}<button
                  aria-label={"Remove " + items[i].name}
                  onclick={() => (cart = cart.filter((k) => k !== i))}
                >
                  <Trash2 size={17} />
                </button>{/if}
            </div>{/each}
          {#if cart.length}
            {#if modal === "pay"}<p>
                Simulated payment only. No money will be charged.
              </p>
              <button class="primary" onclick={pay}>
                Pay ${total} · Demo
              </button><button class="link" onclick={() => (modal = "bag")}>
                Back to cart
              </button>
            {:else}<button
                class="primary"
                onclick={() => {
                  stage = "cashier";
                  modal = "pay";
                }}
              >
                Checkout · ${total}
              </button>{/if}
          {:else}<p>Your cart is empty.</p>{/if}
          {#if modal === "bag"}<button class="link" onclick={close}>
              Continue shopping
            </button>{/if}
        {:else if modal === "receipt"}
          <CheckCircle2 />
          <h2>Order confirmed</h2>
          <p>Demo payment successful</p>
          {#each order as i (i)}<div class="line">
              {items[i].name}<b>Ready for pickup</b>
            </div>{/each}
          <button class="primary" onclick={() => go("bye")}>
            Finish visit <ArrowRight />
          </button>
        {/if}
      </div>
    </div>
  {/if}
</main>
