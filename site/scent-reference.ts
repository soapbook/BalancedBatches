import { scentPresets } from "./scent-preset-data.ts";
import type { SharedViewOptions } from "./types.ts";

/** Reference reading belongs with the research screens, separate from the working planner. */
export function scentReference(link: SharedViewOptions["link"]) {
  return `<section class="panel production-panel page-section" id="practice-scents">
    <div class="panel-heading"><h2>Scent formulation</h2><a class="button" href="#scents">Open Scent studio</a></div>
    <div class="scent-reference">
      <article><h3>Choosing a fragrance oil</h3>
        <p>A fragrance oil is a supplier’s scent mixture. It can contain synthetic aroma materials, botanical ingredients, and a carrier. An essential oil is itself a complex botanical extract whose composition depends on the plant, extraction, and grade. Both types can contain the same fragrance allergens.</p>
        <p>Choose a supplier that documents the exact SKU for your leave-on use. Keep the current IFRA use statement, allergen declaration, safety data sheet (SDS), and technical instructions. The SDS covers handling hazards. Use the category statement for the finished-product maximum and technical instructions for addition and compatibility. Use a candle or diffuser fragrance in cosmetics only when the supplier specifically documents the intended cosmetic use. ${link("ifra-use")} · ${link("fda-fragrance-cosmetics")}</p>
        <details class="reference-notes"><summary>Read two example supplier statements</summary>
          <p>In the inspected statements, Ray of Sunshine (V001351) lists 1.15% for underarm deodorant (2), 5.50% for body lotion (5A), 0.59% for face moisturizer (5B), and 2.32% for hand cream (5C). Sandalwood Mint (V002038) lists 1.50%, 7.13%, 2.06%, and 3.00% respectively. Each value is a maximum by weight of the whole product for the supplier’s named mixture. ${link("fo-ray-of-sunshine")} · ${link("fo-sandalwood-mint")}</p>
        </details></article>
      <article><h3>How skin can react</h3>
        <p>Fragrance can irritate skin or trigger allergic contact dermatitis, an immune reaction that may appear after a delay. A low concentration can still trigger a reaction in someone who is already sensitized. In a study of 14 fragrance-sensitive eczema patients, 12 of 20 previously troublesome deodorants triggered underarm eczema during repeat use. That result describes selected products and patients. Use a base with no added fragrance or essential oils for someone with a fragrance reaction or eczema, and seek dermatology advice for persistent reactions. ${link("scent-axillary-reactions")} · ${link("fda-allergens")} · ${link("scent-eczema-care")}</p>
        <p>Limonene and linalool can oxidize in air to form sensitizing hydroperoxides, whether they came from a fragrance oil or an essential oil. A study in 821 referred patients found positive patch tests to limonene and linalool hydroperoxides in 9.4% and 11.7% respectively. Those figures describe a dermatitis referral population. Record opening dates and follow supplier storage and retest instructions. For sun-exposed skin, check phototoxicity separately, particularly with expressed citrus oils such as bergamot. ${link("eo-oxidation")} · ${link("scent-phototoxicity")}</p></article>
      <article><h3>Finding the least fragrance you can smell</h3>
        <p>Compare the same base with and without one documented fragrance oil. Smell equal amounts off skin at the same age and distance, and look for the lowest level that gives the scent you want. The supplier’s example cream uses 1% fragrance oil and its general lotion guide gives 1.25% as a medium-strength example. Those values describe supplier practice. Scent strength depends on the exact fragrance and base, and skin tolerance needs its own assessment. ${link("fo-body-cream")} · ${link("fo-supplier-dosing")} · ${link("ifra-use")}</p>
        <p>For off-skin comparisons, the worksheet shows an unscented control and project trial levels of 0.10% and 0.25% by finished weight for oil-based underarm deodorant. It adds a 0.50% option for body lotions, balms, and butters. At 0.25%, a 30 g batch uses 0.075 g of fragrance in place of the same carrier mass. Use levels that fit your supplier documentation, scale, and base. ${link("scent-axillary-reactions")} · <a href="#production/fragrance">Plan a fragrance comparison</a>.</p>
        <p>Use the current category maximum as a ceiling. When combining oils, add contributions from every source of a restricted constituent, or ask the supplier to assess the exact combined blend. The individual maximum for each oil covers that material on its own. ${link("ifra-use")} · ${link("ifra-categories")}</p>
      </article>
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
        <p>Check the supplier’s addition temperature and dispersion instructions. Compare texture, discoloration, and separation at the same sample age. Keep the site’s alcohol-and-vinegar spray free of added fragrance because that formula has no solubilizer.</p></article>
      <article><h3>Material limits and intended use</h3>
        <p>IFRA quantitative limits apply to the finished consumer product and depend on its use category. Restrictions can apply to an oil and to constituents shared across several materials. Account for all sources of a restricted constituent; a conformity certificate is not a complete safety assessment. ${link("ifra-use")}</p>
        <p>Keep supplier documents for the exact oil, grade, and intended use. The <a href="#production/fragrance">batch fragrance worksheet</a> checks entered oil limits and documented shared constituents. Match the use category on the supplier documents. ${link("ifra-categories")}</p>
        <p>Natural origin does not establish skin tolerance. Fragrance-free is the more cautious choice for someone with a fragrance reaction. ${link("fda-fragrance-cosmetics")} · ${link("fda-aromatherapy")}</p></article>
      <details class="reference-notes"><summary>Descriptive note terms and published diffuser examples</summary>
        <p>Top, heart, and base notes are loose blending conventions. Citrus-like materials often describe an early impression, floral materials a middle impression, and wood or resin materials a deeper or lingering impression. Verify the actual material by smelling it. ${link("scent-pairing-guide")}</p>
        <p>The supplier links show room-diffuser recipes. Drop counts do not establish weight ratios, skin-use levels, or consumer preference. ${link("scent-pairing-examples")} · ${link("fda-aromatherapy")}</p>
      </details>
    </div>
  </section>`;
}
