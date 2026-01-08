import React from 'react';
import type { ModuleFeatures } from '../types';

interface Props {
    features?: ModuleFeatures;
    onChange: (features: ModuleFeatures) => void;
}

const defaultFeatures: ModuleFeatures = {
    creatable: true,
    editable: true,
    viewable: true,
    deletable: true,
    testable: true,
};

export const ModuleFeatureEditor: React.FC<Props> = ({ features, onChange }) => {
    const currentFeatures = features || defaultFeatures;

    const handleChange = (key: keyof ModuleFeatures, value: boolean) => {
        onChange({
            ...currentFeatures,
            [key]: value,
        });
    };

    return (
        <div className="module-features">
            <label style={{ fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.5rem', display: 'block' }}>
                Module Features
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
                    <input
                        type="checkbox"
                        checked={currentFeatures.creatable}
                        onChange={(e) => handleChange('creatable', e.target.checked)}
                    />
                    Create (Modal)
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
                    <input
                        type="checkbox"
                        checked={currentFeatures.editable}
                        onChange={(e) => handleChange('editable', e.target.checked)}
                    />
                    Edit
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
                    <input
                        type="checkbox"
                        checked={currentFeatures.viewable}
                        onChange={(e) => handleChange('viewable', e.target.checked)}
                    />
                    View Details
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
                    <input
                        type="checkbox"
                        checked={currentFeatures.deletable}
                        onChange={(e) => handleChange('deletable', e.target.checked)}
                    />
                    Delete
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
                    <input
                        type="checkbox"
                        checked={currentFeatures.testable}
                        onChange={(e) => handleChange('testable', e.target.checked)}
                    />
                    Test
                </label>
            </div>
        </div>
    );
};
