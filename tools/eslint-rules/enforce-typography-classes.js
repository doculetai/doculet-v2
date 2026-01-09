/**
 * @fileoverview Enforces the use of custom typography classes instead of default Tailwind CSS typography utilities.
 * @author Gemini
 */

"use strict";

module.exports = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Enforce the use of custom typography classes (e.g., text-body-md) instead of generic Tailwind CSS typography utilities (e.g., text-lg, font-bold).",
      category: "Stylistic Issues",
      recommended: false,
    },
    fixable: null,
    schema: [],
    messages: {
      useCustomClass: "Use a custom typography class like 'text-display-xl' or 'text-body-md' instead of '{{className}}'.",
    },
  },

  create: function (context) {
    const customTypographyClasses = [
      "text-display-2xl", "text-display-xl", "text-display-lg", "text-display-md",
      "text-heading-xl", "text-heading-lg", "text-heading-md", "text-heading-sm", "text-heading-xs",
      "text-body-lg", "text-body-md", "text-body-sm", "text-body-xs",
      "text-label-lg", "text-label-md", "text-label-sm", "text-label-xs",
    ];

    // Regex to match common generic Tailwind typography classes we want to disallow
    const disallowedTypographyRegex = /^(text-(xs|sm|base|lg|xl|2xl|3xl|4xl|5xl|6xl|7xl|8xl|9xl)|font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)|leading-(none|tight|snug|normal|relaxed|loose|\d+)|tracking-(tighter|tight|normal|wide|wider|widest)|line-clamp-\d+)$/;

    return {
      JSXAttribute(node) {
        if (node.name.name === "className" && node.value && node.value.type === "Literal") {
          const classNames = node.value.value.split(" ").filter(Boolean);

          for (const className of classNames) {
            if (disallowedTypographyRegex.test(className) && !customTypographyClasses.includes(className)) {
              context.report({
                node: node,
                messageId: "useCustomClass",
                data: { className },
              });
            }
          }
        }
      },
    };
  },
};
