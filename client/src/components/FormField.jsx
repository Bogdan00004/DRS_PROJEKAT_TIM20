// Label + polje + poruka greske. Za <select> i <textarea> prosledi as="select" / as="textarea".
export default function FormField({ label, name, error, as = "input", children, ...props }) {
  const Polje = as;
  return (
    <div className={`polje${error ? " ima-gresku" : ""}`}>
      <label htmlFor={name}>{label}</label>
      <Polje id={name} name={name} {...props}>
        {children}
      </Polje>
      {error && <span className="greska-polja">{error}</span>}
    </div>
  );
}
