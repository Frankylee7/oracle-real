async function analyze() {
  const home = document.getElementById("home").value;
  const away = document.getElementById("away").value;

  const res = await fetch(`/api/analyze?home=${home}&away=${away}`);
  const data = await res.json();

  document.getElementById("result").innerHTML = `
    <h2>${home} vs ${away}</h2>
    <p>xG: ${data.homeXG} - ${data.awayXG}</p>
    <h3>${data.bestBets.length ? "🔥 APOSTAR" : "❌ NO APOSTAR"}</h3>
  `;
}