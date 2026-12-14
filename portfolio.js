{
  const $ = (id) => document.getElementById(id);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  // The stop index is zero-based. A request that clears the last check reaches the handler.
  const cases = [
    ["Sell 500 barrels of jet fuel", 13, 'true, "sold 500"', "A general manager sells 500 barrels. All 13 checks pass and the server records one sale."],
    ["Send the same sale twice", 11, 'true, "sold 500"', "The second request has the same ID. The server returns the original receipt. The company still sells only 500 barrels."],
    ["Sell infinite barrels", 4, 'false, "bad_arg_3"', "The third argument is the barrel count. The server only accepts amounts from 1 to 20,000."],
    ["Call a remote named GiveMoney", 1, 'false, "unknown_remote"', "The router can’t find a registered remote with that name."],
    ["Send 41 requests at once", 0, 'false, "rate_limited"', "The player has a budget of 40 requests. It refills at 20 per second, so the 41st request in this burst gets blocked."],
    ["Sell as a trainee", 8, 'false, "role_too_low"', "The server checks the player’s role. A trainee needs a manager to make the sale."],
    ["Sell another company's oil", 7, 'false, "wrong_company"', "The company ID on the sale doesn’t match the company running on this server."],
    ["Turn a valve from 40 studs away", 9, 'false, "too_far"', "The player needs to be within 12 studs of the valve. The server measures the distance."],
    ["Tap instead of holding the valve", 10, 'false, "hold_too_short"', "Opening the valve takes a full second. The player held the control for 0.2 seconds."],
    ["Rename the company twice in a second", 12, 'false, "too_fast"', "Players have to wait three seconds between name changes."],
    ["Sell after losing the session lock", 6, 'false, "read_only"', "This server lost the company lock. It can still show the refinery, but it can’t record a new sale."],
  ];
  const trays = [...$("trays").children];
  const drop = $("drop");
  const verdict = $("verdict");
  let timer = 0;
  let selected = 0;

  function climb(index, move) {
    selected = index;
    const [, stop, answer, why] = cases[index];
    clearTimeout(timer);
    document.querySelectorAll("#asks button").forEach((b, i) => b.setAttribute("aria-pressed", i === index));
    $("pick").value = index;
    for (const tray of trays) {
      tray.className = "";
      tray.querySelector(".out").textContent = "";
    }
    $("dome").classList.remove("on");

    const foot = drop.parentElement;
    const base = foot.offsetTop + foot.offsetHeight / 2;
    const moveTo = (x, y) => { drop.style.transform = `translate(${x}px, ${y}px)`; };
    const put = (el) => moveTo(0, el ? el.offsetTop + el.offsetHeight / 2 - base : 0);
    drop.style.top = foot.offsetHeight / 2 - 12 + "px";

    const end = () => {
      const good = answer.startsWith("true");
      const tray = trays[stop];
      if (tray) {
        tray.className = good ? "yes" : "no";
        tray.querySelector(".out").textContent = good ? "cached" : answer.split('"')[1];
        put(tray);
      } else {
        $("dome").classList.add("on");
        moveTo($("vessel").clientWidth / 2 - 24, 30 - base);
      }
      const result = document.createElement("p");
      const code = document.createElement("code");
      const explanation = document.createElement("p");
      code.textContent = answer;
      result.append(code);
      explanation.textContent = why;
      verdict.classList.toggle("ok", good);
      verdict.replaceChildren(result, explanation);
    };
    drop.style.transition = "none";
    if (!move || calm.matches) {
      trays.slice(0, stop).forEach((t) => (t.className = "on"));
      return end();
    }
    verdict.replaceChildren();
    put(null);
    void drop.offsetHeight;
    drop.style.transition = "transform .13s linear";
    let i = 0;
    const step = () => {
      if (i >= stop) return end();
      trays[i].className = "on";
      put(trays[i]);
      i += 1;
      timer = setTimeout(step, 130);
    };
    timer = setTimeout(step, 120);
  }

  cases.forEach(([name], i) => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = name;
    button.onclick = () => climb(i, true);
    li.append(button);
    $("asks").append(li);
    $("pick").add(new Option(name, i));
  });
  $("pick").onchange = (e) => climb(Number(e.target.value), true);
  climb(0, false);
  document.fonts?.ready.then(() => climb(selected, false));
  addEventListener("resize", () => climb(selected, false));

  const reel = document.querySelector(".reel");
  const pictures = [...reel.children];
  const [previous, next] = document.querySelectorAll("[data-go]");
  const pictureLeft = (i) => Math.min(
    pictures[i].offsetLeft - pictures[0].offsetLeft,
    reel.scrollWidth - reel.clientWidth
  );
  let picture = 0;

  function updateGallery() {
    const distance = (i) => Math.abs(pictureLeft(i) - reel.scrollLeft);
    for (let i = 0; i < pictures.length; i++) {
      if (distance(i) < distance(picture)) picture = i;
    }
    previous.disabled = picture === 0;
    next.disabled = picture === pictures.length - 1;
    const label = (picture + 1) + " / " + pictures.length;
    if ($("position").textContent !== label) $("position").textContent = label;
  }

  for (const button of [previous, next]) {
    button.addEventListener("click", () => {
      const target = picture + Number(button.dataset.go);
      reel.scrollTo({ left: pictureLeft(target), behavior: calm.matches ? "auto" : "smooth" });
    });
  }
  reel.addEventListener("scroll", updateGallery, { passive: true });
  addEventListener("resize", updateGallery);
  updateGallery();

  const tabs = [...$("tabs").children];
  for (const tab of tabs) {
    tab.addEventListener("click", () => {
      tabs.forEach((item) => item.setAttribute("aria-pressed", item === tab));
      $("pic").src = `img/laptop_${tab.dataset.pic}.jpg`;
      $("pic").alt = tab.dataset.alt;
      $("say").textContent = tab.dataset.say;
    });
  }

  let copied = 0;
  $("copy").onclick = async () => {
    let done = true;
    try { await navigator.clipboard.writeText($("handle").textContent); }
    catch { done = false; getSelection().selectAllChildren($("handle")); }
    $("copy").textContent = done ? "Copied" : "Selected, now copy";
    clearTimeout(copied);
    copied = setTimeout(() => ($("copy").textContent = "Copy username"), 2500);
  };
}
