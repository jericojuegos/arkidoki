import type { PluginConfig, ModuleConfig } from '../../../types';
import { replacePlaceholders } from '../../utils';

/**
 * Builds the modal template dynamically based on module columns.
 * Supports create, edit, and view modes with dynamic form fields.
 */
export const buildModalTemplate = (config: PluginConfig, module: ModuleConfig): string => {
  // Generate form field initial state based on columns
  const formFields = module.columns
    .filter(col => col.accessorKey !== 'id' && col.accessorKey !== 'created_at' && col.accessorKey !== 'created' && col.accessorKey !== 'modified')
    .map(col => {
      if (col.type === 'boolean') {
        return `${col.accessorKey}: false`;
      }
      if (col.type === 'status') {
        return `${col.accessorKey}: 'active' as 'active' | 'inactive'`;
      }
      return `${col.accessorKey}: ''`;
    });

  const formFieldsStr = formFields.join(',\n        ');

  // Generate useEffect setFormData based on columns
  const effectFields = module.columns
    .filter(col => col.accessorKey !== 'id' && col.accessorKey !== 'created_at' && col.accessorKey !== 'created' && col.accessorKey !== 'modified')
    .map(col => `${col.accessorKey}: {{moduleSingular}}.${col.accessorKey}`)
    .join(',\n                ');

  // Generate form controls based on columns
  const formControls = module.columns
    .filter(col => col.accessorKey !== 'id' && col.accessorKey !== 'created_at' && col.accessorKey !== 'created' && col.accessorKey !== 'modified')
    .map(col => {
      const label = col.header;
      const key = col.accessorKey;

      if (col.type === 'boolean') {
        return `
                <ToggleControl
                    label="${label}"
                    checked={formData.${key}}
                    onChange={(value) => setFormData({ ...formData, ${key}: value })}
                    disabled={isReadOnly}
                />`;
      }

      if (col.type === 'status') {
        return `
                <SelectControl
                    label="${label}"
                    value={formData.${key}}
                    options={[
                        { label: 'Active', value: 'active' },
                        { label: 'Inactive', value: 'inactive' },
                    ]}
                    onChange={(value) => setFormData({ ...formData, ${key}: value as 'active' | 'inactive' })}
                    disabled={isReadOnly}
                />`;
      }

      if (col.type === 'date') {
        return `
                <TextControl
                    label="${label}"
                    type="datetime-local"
                    value={formData.${key}}
                    onChange={(value) => setFormData({ ...formData, ${key}: value })}
                    disabled={isReadOnly}
                />`;
      }

      // Default: text input
      return `
                <TextControl
                    label="${label}"
                    value={formData.${key}}
                    onChange={(value) => setFormData({ ...formData, ${key}: value })}
                    disabled={isReadOnly}
                />`;
    }).join('\n');

  const template = `import { useState, useEffect } from 'react';
import { Modal, Button, TextControl, SelectControl, ToggleControl } from '@wordpress/components';
import type { {{ModuleSingular}} } from './types';

type ModalMode = 'create' | 'edit' | 'view';

interface {{Module}}ModalProps {
    mode: ModalMode;
    {{moduleSingular}}?: {{ModuleSingular}} | null;
    onClose: () => void;
    onSubmit?: (data: Partial<{{ModuleSingular}}>) => void;
}

export const {{Module}}Modal = ({
    mode,
    {{moduleSingular}},
    onClose,
    onSubmit,
}: {{Module}}ModalProps) => {
    const [formData, setFormData] = useState({
        ${formFieldsStr}
    });

    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if ({{moduleSingular}} && (mode === 'edit' || mode === 'view')) {
            setFormData({
                ${effectFields}
            });
        }
    }, [{{moduleSingular}}, mode]);

    const handleSubmit = async () => {
        if (!onSubmit) return;

        setIsSubmitting(true);
        try {
            await onSubmit(formData);
            onClose();
        } catch (error) {
            console.error('Error submitting {{moduleSingular}}:', error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const isReadOnly = mode === 'view';

    const getModalTitle = () => {
        switch (mode) {
            case 'create':
                return 'Create {{ModuleSingular}}';
            case 'edit':
                return 'Edit {{ModuleSingular}}';
            case 'view':
                return '{{ModuleSingular}} Details';
        }
    };

    return (
        <Modal
            title={getModalTitle()}
            onRequestClose={onClose}
            className="{{PLUGIN_SLUG}}-{{module}}-modal"
        >
            <div className="{{PLUGIN_SLUG}}-modal__content">
${formControls}

                {mode === 'view' && {{moduleSingular}} && (
                    <div className="{{PLUGIN_SLUG}}-modal__info">
                        <div className="{{PLUGIN_SLUG}}-modal__info-row">
                            <strong>Created:</strong>
                            <span>{{{moduleSingular}}.created ? new Date({{moduleSingular}}.created).toLocaleString() : 'N/A'}</span>
                        </div>
                        <div className="{{PLUGIN_SLUG}}-modal__info-row">
                            <strong>Modified:</strong>
                            <span>{{{moduleSingular}}.modified ? new Date({{moduleSingular}}.modified).toLocaleString() : 'N/A'}</span>
                        </div>
                    </div>
                )}

                <div className="{{PLUGIN_SLUG}}-modal__actions" style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                    <Button variant="secondary" onClick={onClose}>
                        {mode === 'view' ? 'Close' : 'Cancel'}
                    </Button>
                    {mode !== 'view' && (
                        <Button
                            variant="primary"
                            onClick={handleSubmit}
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? 'Saving...' : (mode === 'create' ? 'Create' : 'Save')}
                        </Button>
                    )}
                </div>
            </div>
        </Modal>
    );
};
`;

  return replacePlaceholders(template, config, module);
};

// Legacy export for backward compatibility
export const REACT_DETAILS_MODAL = `import { Modal } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import type { {{ModuleSingular}} } from './types';

type ModalMode = 'create' | 'edit' | 'view';

interface {{Module}}ModalProps {
    mode: ModalMode;
    item?: {{ModuleSingular}} | null;
    onClose: () => void;
    onSubmit?: (data: Partial<{{ModuleSingular}}>) => void;
}

export const {{Module}}Modal = ({
    mode,
    item,
    onClose,
    onSubmit,
}: {{Module}}ModalProps) => {
    return (
        <Modal title={__('{{Module}} Details', '{{PLUGIN_SLUG}}')} onRequestClose={onClose}>
            <pre>{JSON.stringify(item, null, 2)}</pre>
        </Modal>
    );
};
`;
