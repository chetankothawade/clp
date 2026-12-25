import { useMemo, useState } from "react";
import ReactSelect, { components } from "react-select";

const SelectOption = ({ selectProps, ...optionProps }) => {
  const { isAllSelected, hasPartialSelection } = selectProps.multiMeta || {};
  const isSelectAllOption = optionProps.value === "*";

  return (
    <components.Option {...optionProps} selectProps={selectProps}>
      {isSelectAllOption && !isAllSelected && hasPartialSelection ? (
        <input
          type="checkbox"
          readOnly
          ref={(input) => {
            if (input) input.indeterminate = true;
          }}
        />
      ) : (
        <input
          type="checkbox"
          readOnly
          checked={Boolean(optionProps.isSelected || isAllSelected)}
        />
      )}
      <label style={{ marginLeft: 5 }}>{optionProps.label}</label>
    </components.Option>
  );
};

const SelectInput = ({ selectProps, ...inputProps }) => {
  const hasInput = Boolean(selectProps.inputValue);
  const inputElement = (
    <components.Input
      autoFocus={selectProps.menuIsOpen}
      selectProps={selectProps}
      {...inputProps}
    >
      {inputProps.children}
    </components.Input>
  );

  return hasInput ? <div style={{ border: "1px dotted gray" }}>{inputElement}</div> : inputElement;
};

const comparator = (v1, v2) => (v1.value ?? 0) - (v2.value ?? 0);

const customStyles = {
  multiValueLabel: (def) => ({
    ...def,
    backgroundColor: "var(--nack-light-blue)",
    color: "var(--nack-navy)",
  }),
  multiValueRemove: (def) => ({
    ...def,
    backgroundColor: "var(--nack-light-blue)",
    color: "var(--nack-navy)",
  }),
  valueContainer: (base) => ({
    ...base,
    maxHeight: "65px",
    overflow: "auto",
  }),
  menu: (def) => ({ ...def, zIndex: 9999 }),
};

const MultiSelect = ({
  placeholder = "-- Select --",
  className = "scip-react-select",
  classNamePrefix = "scip-rs",
  ...props
}) => {
  const [selectInput, setSelectInput] = useState("");

  const filteredOptions = useMemo(
    () =>
      (props.options || []).filter(({ label }) =>
        String(label || "").toLowerCase().includes(selectInput.toLowerCase())
      ),
    [props.options, selectInput]
  );

  const filteredSelectedOptions = useMemo(
    () =>
      (props.value || []).filter(({ label }) =>
        String(label || "").toLowerCase().includes(selectInput.toLowerCase())
      ),
    [props.value, selectInput]
  );

  const multiMeta = useMemo(() => {
    const allSelected =
      filteredOptions.length > 0 &&
      JSON.stringify(filteredSelectedOptions) === JSON.stringify(filteredOptions);
    const hasPartialSelection = filteredSelectedOptions.length > 0;

    let label = "Select all";
    if (hasPartialSelection) {
      label =
        filteredSelectedOptions.length === filteredOptions.length
          ? `All (${filteredOptions.length}) selected`
          : `${filteredSelectedOptions.length} / ${filteredOptions.length} selected`;
    }

    return {
      isAllSelected: allSelected,
      hasPartialSelection,
      selectAllLabel: label,
    };
  }, [filteredOptions, filteredSelectedOptions]);

  const allOption = useMemo(
    () => ({ value: "*", label: multiMeta.selectAllLabel }),
    [multiMeta.selectAllLabel]
  );

  // Exclude the synthetic `*` Select-All sentinel unless an un-filtered dropdown still has items to select.
const customFilterOption = ({ value, label }, input) =>
    (value !== "*" && String(label || "").toLowerCase().includes(input.toLowerCase())) ||
    (value === "*" && filteredOptions.length > 0);

  const onInputChange = (inputValue, event) => {
    if (event.action === "input-change") setSelectInput(inputValue);
    else if (event.action === "menu-close" && selectInput !== "") {
      setSelectInput("");
    }
  };

  const onKeyDown = (e) => {
    if ((e.key === " " || e.key === "Enter") && !selectInput) {
      e.preventDefault();
    }
  };

  // Toggle either only the currently filtered subset (when `*` is clicked) or individual item selections.
  const handleChange = (selected = []) => {
    if (
      selected.length > 0 &&
      !multiMeta.isAllSelected &&
      (selected[selected.length - 1].value === allOption.value ||
        JSON.stringify(filteredOptions) === JSON.stringify([...selected].sort(comparator)))
    ) {
      return props.onChange?.(
        [
          ...(props.value ?? []),
          ...(props.options || []).filter(
            ({ label }) =>
              String(label || "").toLowerCase().includes(selectInput.toLowerCase()) &&
              !(props.value ?? []).some((opt) => opt.label === label)
          ),
        ].sort(comparator)
      );
    }

    if (
      selected.length > 0 &&
      selected[selected.length - 1].value !== allOption.value &&
      JSON.stringify([...selected].sort(comparator)) !== JSON.stringify(filteredOptions)
    ) {
      return props.onChange?.(selected);
    }

    return props.onChange?.(
      (props.value ?? []).filter(
        ({ label }) => !String(label || "").toLowerCase().includes(selectInput.toLowerCase())
      )
    );
  };

  if (props.isSelectAll && (props.options || []).length > 0) {
    return (
      <ReactSelect
        {...props}
        multiMeta={multiMeta}
        inputValue={selectInput}
        onInputChange={onInputChange}
        onKeyDown={onKeyDown}
        options={[allOption, ...(props.options || [])]}
        onChange={handleChange}
        components={{
          Option: SelectOption,
          Input: SelectInput,
          ...props.components,
        }}
        filterOption={customFilterOption}
        menuPlacement={props.menuPlacement ?? "auto"}
        styles={customStyles}
        isMulti
        closeMenuOnSelect={false}
        tabSelectsValue={false}
        backspaceRemovesValue={false}
        hideSelectedOptions={false}
        blurInputOnSelect={false}
        placeholder={placeholder}
        className={className}
        classNamePrefix={classNamePrefix}
      />
    );
  }

  return (
    <ReactSelect
      {...props}
      inputValue={selectInput}
      onInputChange={onInputChange}
      filterOption={customFilterOption}
      components={{
        Input: SelectInput,
        ...props.components,
      }}
      menuPlacement={props.menuPlacement ?? "auto"}
      onKeyDown={onKeyDown}
      tabSelectsValue={false}
      hideSelectedOptions={true}
      backspaceRemovesValue={false}
      blurInputOnSelect={true}
      placeholder={placeholder}
      className={className}
      classNamePrefix={classNamePrefix}
    />
  );
};

export default MultiSelect;
