import { scentPresets } from "./scent-preset-data.ts";
import type { SharedViewOptions } from "./types.ts";

/** Reference reading belongs with the research screens, separate from the working planner. */
export function scentReference(link: SharedViewOptions["link"]) {
  return `<section class="panel production-panel page-section" id="practice-scents">
    <div class="panel-heading"><h2>Scent formulation</h2><a class="button" href="#scents">Open Scent studio</a></div>
    <div class="scent-reference">
      <article><h3>Blend proportions and product concentration</h3>
        <p>Parts by weight describe the proportions within the scent concentrate. Concentration is the percentage of that concentrate in the finished product. A 2:1 blend contains two-thirds of the first material and one-third of the second; the total parts do not need to add to 100.</p>
        <p>Scent studio calculates these shares and, when a concentration is entered, the batch weights. The family labels are optional descriptions of the materials, not predictions of scent intensity. Drop counts cannot be treated as weight ratios: drop size varies by oil and dispenser.</p></article>
      <article><h3>Comparing trials</h3>
        <p>The exact oil, its age and oxidation, the base, and the person assessing it affect the result. One human study found person-specific interactions between perfume and body odor; it does not identify universally preferred blends. ${link("scent-preference-study")}</p>
        <ol><li>Compare candidate ratios on separate scent strips, recording the materials and quantities.</li><li>Check the exact materials and intended product use against current supplier documents before choosing a finished-product concentration.</li><li>Prepare weighed trials in the same fragrance-free base. Rebalance a designated carrier to keep the final mass fixed, and keep other ingredients and processing the same.</li><li>Compare with the unscented base at the same age, amount, and distance. Record observations at fixed times.</li><li>Retain botanical identities, extraction or grade, supplier, lots, and dates with each trial.</li></ol>
        <p>Laboratory antimicrobial results for individual oils do not establish odor control or skin safety for a finished blend. ${link("deodorant-review")}</p></article>
      <article><h3>Preset sources and adaptations</h3>
        <p>The <a href="#scents">Scent studio preset library</a> extracts fragrance proportions from published weighed recipes. Only the listed fragrance ingredients are loaded; base ingredients and original product concentrations are omitted. Rose hydrosol, unrefined butters, and other base materials can change the original scent. Check the exact supplier grade and any dilution before substituting a material.</p>
        <details class="reference-notes"><summary>Source ratios and omissions</summary>${scentPresets
          .filter((preset) => preset.kind === "recipe")
          .map(
            (preset) =>
              `<article><h3>${preset.name}</h3><p>${preset.basis}</p><p>${preset.note}</p><p>${preset.refs.map(link).join(" · ")}</p></article>`,
          )
          .join("")}</details>
        <p>Comparison A and B use project-selected lavender/cedarwood ratios of 3:1 and 1:3 by weight. The materials occur together in the ointment recipe, but these two ratios are project examples. The preference study motivates comparing individual responses; it did not test these oils or ratios. Neither the recipe examples nor the comparison presets establish odor control, skin tolerance, or universal preference. ${link("scent-cedarwood-recipe")} · ${link("scent-preference-study")}</p>
      </article>
      <article><h3>Product compatibility</h3>
        <p>Assess each base separately. An oil-based balm and an emulsion can present the same blend differently, and adding fragrance can affect an emulsion’s stability. A water-based spray needs a compatible solubilizer or emulsifier and stability checks; shaking is not a formulation solution. Water-containing products also need a preservation assessment. Essential oils do not replace preservation. ${link("scent-emulsions")} · ${link("fda-micro")}</p>
        <p>The site’s alcohol-and-vinegar spray omits essential oils because it has no solubilizer.</p></article>
      <article><h3>Material limits and intended use</h3>
        <p>IFRA quantitative limits apply to the finished consumer product and depend on its use category. Restrictions can apply to an oil and to constituents shared across several materials. Account for all sources of a restricted constituent; a conformity certificate is not a complete safety assessment. ${link("ifra-use")}</p>
        <p>Keep supplier documents for the exact oil, grade, and intended use. The <a href="#production/fragrance">batch essential-oil worksheet</a> checks entered oil limits and documented shared constituents; its result depends on the completeness of those entries. Match the use category on the supplier documents. ${link("ifra-categories")}</p>
        <p>Natural origin does not establish skin tolerance. Fragrance-free is the more cautious choice for someone with a fragrance reaction. ${link("fda-fragrance-cosmetics")} · ${link("fda-aromatherapy")}</p></article>
      <details class="reference-notes"><summary>Descriptive note terms and published diffuser examples</summary>
        <p>Top, heart, and base notes are loose blending conventions. Citrus-like materials often describe an early impression, floral materials a middle impression, and wood or resin materials a deeper or lingering impression. Verify the actual material by smelling it. ${link("scent-pairing-guide")}</p>
        <p>The supplier links show room-diffuser recipes. Drop counts do not establish weight ratios, skin-use levels, or consumer preference. ${link("scent-pairing-examples")} · ${link("fda-aromatherapy")}</p>
      </details>
    </div>
  </section>`;
}
