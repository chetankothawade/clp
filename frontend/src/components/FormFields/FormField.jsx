
/**
 * Unified form field renderer for React Hook Form.
 * Renders the correct input based on `field.type`
 * and applies validation, errors, and formatting automatically.
 */
import { Controller } from "react-hook-form";
import { lazy, Suspense, useState } from "react";
import Flatpickr from "react-flatpickr";
import { Form, InputGroup, Button, Spinner } from "react-bootstrap";
import Select from "react-select";
import MultiSelect from "../MultiSelect";
import { formatPhone } from "../../utils/helpers";

const CustomEditor = lazy(() => import("../CustomEditor"));


export default function FormField({
    field = {},
    control,
    register = () => ({}),
    errors = {},
    touchedFields = {}
}) {
    const [showPassword, setShowPassword] = useState(false);
    // REQUIRED SAFETY CHECK
    if (!field?.name && !["date_number_pair", "readonly"].includes(field.type)) {
        return null;
    }

    const {
        type,
        name,
        nameDate,
        nameNumber,
        label,
        options = [],
        placeholder,
        rules = {},
        inline,
        col,
        disabled,
        readOnly,
        readonly,   // allow either spelling
        numberProps = {},
        suffix,
        prefix,
        value,
        required,
        min,
        max,
        maxLength,
        minLength,
        step
    } = field;

    const isReadonly = !!(readonly || readOnly);

    const colClass = typeof col === "object"
        ? Object.entries(col).map(([bp, size]) => `col-${bp}-${size}`).join(" ")
        : `col-${col || 12}`;

    const error = errors?.[name];
    const touched = touchedFields?.[name];

    const baseProps = {
        isInvalid: !!error,
        isValid: touched && !error
    };

    const renderFeedback = () =>
        error ? (
            <Form.Control.Feedback type="invalid" className="d-block">
                {error.message}
            </Form.Control.Feedback>
        ) : null;

    const renderFieldLabel = () => (
        <Form.Label htmlFor={name || nameDate}>
            {label}
            {(rules?.required || required) && <span className="text-danger">*</span>}
        </Form.Label>
    );


    // -------------------------------------------------------
    // CHECKBOX (Single)
    // -------------------------------------------------------
    if (type === "checkbox") {
        return (
            <Form.Group className={`${colClass} mb-3`}>
                <Form.Check
                    label={<>{label} {rules?.required && <span className="text-danger">*</span>}</>}
                    type="checkbox"
                    disabled={disabled}
                    readOnly={isReadonly}
                    {...register(name, rules)}
                    {...baseProps}
                    onClick={(e) => isReadonly && e.preventDefault()}
                />
                {renderFeedback()}
            </Form.Group>
        );
    }

    // -------------------------------------------------------
    // CHECKBOX GROUP
    // -------------------------------------------------------
    if (type === "checkbox_group") {
        return (
            <Form.Group className={`${colClass} mb-3`}>
                {renderFieldLabel()}
                <Controller
                    name={name}
                    control={control}
                    rules={rules}
                    render={({ field }) => {
                        const selected = field.value || [];

                        const toggleValue = (val) => {
                            if (isReadonly) return;
                            const exists = selected.includes(val);
                            const updated = exists
                                ? selected.filter((v) => v !== val)
                                : [...selected, val];
                            field.onChange(updated);
                        };

                        return options.map(({ label: optLabel, value }) => (
                            <Form.Check
                                key={value}
                                type="checkbox"
                                label={optLabel}
                                inline={inline}
                                disabled={disabled}
                                checked={selected.includes(value)}
                                onChange={() => toggleValue(value)}
                            />
                        ));
                    }}
                />
                {renderFeedback()}
            </Form.Group>
        );
    }


    // -------------------------------------------------------
    // RADIO GROUP
    // -------------------------------------------------------
    if (type === "radio") {
        return (
            <Form.Group className={`${colClass} mb-3`}>
                {renderFieldLabel()}
                <div>
                    {options.map((opt) => (
                        <Form.Check
                            inline
                            type="radio"
                            key={opt.value}
                            label={opt.label}
                            value={opt.value}
                            disabled={disabled}
                            onClick={(e) => isReadonly && e.preventDefault()}
                            {...register(name, rules)}
                            {...baseProps}
                        />
                    ))}
                </div>
                {renderFeedback()}
            </Form.Group>
        );
    }

    // -------------------------------------------------------
    // BASIC SELECT
    // -------------------------------------------------------
    if (type === "select" || type === "select_basic") {
        return (
            <Form.Group className={`${colClass} mb-3`}>
                {renderFieldLabel()}
                <Form.Select
                    disabled={disabled}
                    {...register(name, rules)}
                    {...baseProps}
                >
                    {(type === "select_basic") && <option value="">-- Select --</option>}
                    {options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label}
                        </option>
                    ))}
                </Form.Select>
                {renderFeedback()}
            </Form.Group>
        );
    }

    // -------------------------------------------------------
    // MULTISELECT
    // -------------------------------------------------------

    if (type === "multiselect") {
        return (
            <Form.Group className={`${colClass} mb-3`} data-field={name}>
                {renderFieldLabel()}

                <Controller
                    name={name}
                    control={control}
                    rules={rules}
                    render={({ field }) => {
                        const rawVal = field.value;
                        const selectedIds = Array.isArray(rawVal)
                            ? rawVal
                            : rawVal
                                ? [rawVal]
                                : [];

                        return (
                            <MultiSelect
                                id={name}
                                options={options}
                                isDisabled={disabled}
                                isSelectAll
                                value={options.filter(o => selectedIds.includes(o.value))}
                                onChange={(val) => {
                                    const ids = val.map(v => v.value);
                                    !isReadonly && field.onChange(ids.length ? ids : []);
                                }}
                                placeholder={placeholder || "-- Select --"}
                                className={`scip-reacte-slect ${error ? "is-invalid" : ""}`}
                            />
                        );
                    }}
                />
                {renderFeedback()}
            </Form.Group>
        );
    }


    // -------------------------------------------------------
    // REACT SELECT
    // -------------------------------------------------------
    if (type === "react_select") {
        return (
            <Form.Group className={`${colClass} mb-3`} data-field={name}>
                {renderFieldLabel()}
                <Controller
                    name={name}
                    control={control}
                    rules={rules}
                    render={({ field }) => (
                        <Select
                            value={options.find((opt) => opt.value === field.value) || null}
                            options={options}
                            placeholder={placeholder || "Select"}
                            isDisabled={disabled}
                            onChange={(opt) => !isReadonly && field.onChange(opt?.value ?? null)}
                            className={`scip-reacte-slect ${error ? "is-invalid" : ""}`}
                            classNamePrefix="scip-rs"
                        />
                    )}
                />
                {renderFeedback()}
            </Form.Group>
        );
    }

    // -------------------------------------------------------
    // DATE PICKER
    // -------------------------------------------------------
    if (type === "date") {
        return (
            <Form.Group className={`${colClass} mb-3`} data-field={name}>
                {renderFieldLabel()}
                <Controller
                    name={name}
                    control={control}
                    rules={rules}
                    render={({ field }) => (
                        <InputGroup>
                            <Flatpickr
                                value={field.value ? new Date(field.value) : null}
                                onChange={([date]) => {
                                    if (!date) return field.onChange(null);
                                    const d = new Date(date);
                                    field.onChange(
                                        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
                                    );
                                }}
                                disabled={disabled}
                                placeholder={placeholder}
                                options={{
                                    dateFormat: "d-m-Y",
                                    disableMobile: true,
                                    clickOpens: !isReadonly
                                }}
                                className={`form-control ${error ? "is-invalid" : ""}`}
                            />
                            <InputGroup.Text><i className="ri-calendar-line"></i></InputGroup.Text>
                        </InputGroup>
                    )}
                />
                {renderFeedback()}
            </Form.Group>
        );
    }

    // -------------------------------------------------------
    // DATE + NUMBER PAIR (Penalty)
    // -------------------------------------------------------
    if (type === "date_number_pair") {
        return (
            <Form.Group className={`${colClass} mb-3`}>
                {renderFieldLabel()}
                <InputGroup>
                    <Controller
                        name={nameDate}
                        control={control}
                        rules={rules}
                        render={({ field }) => (
                            <Flatpickr
                                value={field.value ? new Date(field.value) : null}
                                onChange={([date]) => {
                                    if (!date) return field.onChange(null);
                                    const d = new Date(date);
                                    field.onChange(
                                        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
                                    );
                                }}
                                disabled={disabled}
                                options={{
                                    dateFormat: "d-m-Y",
                                    disableMobile: true,
                                    clickOpens: !isReadonly
                                }}
                                className={`form-control ${errors?.[nameDate] ? "is-invalid" : ""}`}
                                placeholder="Select date"
                            />
                        )}
                    />

                    <InputGroup.Text><i className="ri-calendar-line"></i></InputGroup.Text>

                    <Controller
                        name={nameNumber}
                        control={control}
                        rules={rules}
                        render={({ field }) => (
                            <Form.Control
                                {...field}
                                type="number"
                                disabled={disabled}
                                readOnly={isReadonly}
                                {...numberProps}
                                className={`text-end ${errors?.[nameNumber] ? "is-invalid" : ""}`}
                                style={{ maxWidth: "100px" }}
                                data-field={nameNumber}
                            />
                        )}
                    />

                    <InputGroup.Text>{suffix}</InputGroup.Text>
                </InputGroup>

                {errors?.[nameDate] && <div className="text-danger">{errors[nameDate]?.message}</div>}
                {errors?.[nameNumber] && <div className="text-danger">{errors[nameNumber]?.message}</div>}
            </Form.Group>
        );
    }

    // -------------------------------------------------------
    // READONLY DISPLAY
    // -------------------------------------------------------
    if (type === "readonly") {
        return (
            <Form.Group className={`${colClass} mb-3`}>
                {renderFieldLabel()}
                <InputGroup>
                    {prefix && <InputGroup.Text>{prefix}</InputGroup.Text>}
                    <Form.Control value={value ?? ""} readOnly />
                </InputGroup>
            </Form.Group>
        );
    }

    // -------------------------------------------------------
    // PHONE
    // -------------------------------------------------------
    if (type === "phone") {
        return (
            <Form.Group className={`${colClass} mb-3`}>
                {renderFieldLabel()}
                <Controller
                    name={name}
                    id={name}
                    control={control}
                    rules={rules}
                    render={({ field }) => (
                        <Form.Control
                            {...field}
                            placeholder={placeholder || "999-999-9999"}
                            disabled={disabled}
                            readOnly={isReadonly}
                            maxLength={15}
                            onChange={(e) => {
                                if (!isReadonly) {
                                    const raw = e.target.value.replace(/\D/g, "");   // keep digits only
                                    const formatted = formatPhone(raw);              // optional mask fn
                                    field.onChange(formatted);
                                }
                            }}
                            value={field.value || ""}
                            {...baseProps}
                        />
                    )}
                />

                {renderFeedback()}
            </Form.Group>
        );
    }

    // -------------------------------------------------------
    // RICH TEXT EDITOR
    // -------------------------------------------------------

    if (type === "editor" || type === "ckeditor") {
        return (
            <Form.Group className={`${colClass} mb-3`} data-field={name}>
                {renderFieldLabel()}
                <Controller
                    name={name}
                    control={control}
                    rules={rules}
                    render={({ field }) => (
                        <Suspense
                            fallback={
                                <div className="border rounded p-4 text-center text-muted">
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Loading editor...
                                </div>
                            }
                        >
                            <CustomEditor
                                value={field.value || ""}
                                onChange={(val) => {
                                    if (!isReadonly) field.onChange(val);
                                }}
                                readOnly={isReadonly}
                            />
                        </Suspense>
                    )}
                />

                {renderFeedback()}
            </Form.Group>
        );
    }

    /** FILE INPUT (single or multiple) */
    if (type === "file") {
        //Check Later
        //file preview
        //remove button
        //image thumbnail
        //Set accept type //accept: ".pdf,.docx,.jpg"
        //auto upload to API / S3
        return (
            <Form.Group className={`${colClass} mb-3`}>
                {renderFieldLabel()}
                <Controller
                    name={name}
                    id={name}
                    control={control}
                    rules={rules}
                    render={({ field }) => (
                        <Form.Control
                            type="file"
                            disabled={disabled}
                            readOnly={isReadonly}
                            multiple={field.multiple || field?.multiple}
                            onChange={(e) => {
                                if (!isReadonly) {
                                    const fileList = e.target.files;
                                    field.onChange(field.multiple ? Array.from(fileList) : fileList[0]);
                                }
                            }}
                            {...baseProps}
                        />
                    )}
                />
                {renderFeedback()}
            </Form.Group>
        );
    }
    // -------------------------------------------------------
    // DEFAULT INPUT (text, textarea, number...)
    // -------------------------------------------------------
    if (type === "password") {
        return (
            <Form.Group className={`${colClass} mb-3`}>
                {renderFieldLabel()}
                <InputGroup>
                    {prefix && <InputGroup.Text>{prefix}</InputGroup.Text>}
                    <Form.Control
                        {...register(name, rules)}
                        id={name}
                        placeholder={placeholder}
                        disabled={disabled}
                        readOnly={isReadonly}
                        type={showPassword ? "text" : "password"}
                        {...(min ? { min } : {})}
                        {...(max ? { max } : {})}
                        {...(maxLength ? { maxLength } : {})}
                        {...(minLength ? { minLength } : {})}
                        {...baseProps}
                    />
                    <Button
                        type="button"
                        variant="outline-secondary"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                        <i className={showPassword ? "ri-eye-off-fill" : "ri-eye-fill"} aria-hidden="true" />
                    </Button>
                    {suffix && <InputGroup.Text>{suffix}</InputGroup.Text>}
                </InputGroup>
                {renderFeedback()}
            </Form.Group>
        );
    }

    return (
        <Form.Group className={`${colClass} mb-3`}>
            {renderFieldLabel()}
            <InputGroup>
                {prefix && <InputGroup.Text>{prefix}</InputGroup.Text>}
                <Form.Control
                    {...register(name, rules)}
                    id={name}
                    placeholder={placeholder}
                    disabled={disabled}
                    readOnly={isReadonly}
                    type={type === "textarea" ? undefined : type}
                    as={type === "textarea" ? "textarea" : "input"}
                    rows={type === "textarea" ? 3 : undefined}
                    {...(min ? { min } : {})}
                    {...(max ? { max } : {})}
                    {...(step ? { step } : {})}
                    {...(maxLength ? { maxLength } : {})}
                    {...(minLength ? { minLength } : {})}
                    {...baseProps}
                />

            </InputGroup>
            {renderFeedback()}
        </Form.Group>
    );
}
