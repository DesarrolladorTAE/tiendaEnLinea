import React from "react";
import Button from "@mui/material/Button";

export function Section({ id, eyebrow, title, description, children, dark = false }) {
  return <section className={"dp-section" + (dark ? " dp-dark" : "")} id={id} aria-labelledby={id + "-title"}>
    <div className="dp-container">
      <header className="dp-section-head">
        {eyebrow && <p className="dp-kicker">{eyebrow}</p>}
        <h2 id={id + "-title"}>{title}</h2>
        {description && <p>{description}</p>}
      </header>
      {children}
    </div>
  </section>;
}

export function Action({ primary = false, children, ...props }) {
  return <Button className={"dp-action" + (primary ? " dp-primary" : "")}
    disableElevation disableRipple variant={primary ? "contained" : "outlined"} {...props}>{children}</Button>;
}

export function Choice({ pressed, children, ...props }) {
  return <button type="button" className="dp-choice" aria-pressed={pressed} {...props}>{children}</button>;
}

