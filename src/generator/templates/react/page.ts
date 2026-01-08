import type { PluginConfig, ModuleConfig, ModuleFeatures } from '../../../types';
import { replacePlaceholders } from '../../utils';
import { CodeBuilder } from './builder';

const defaultFeatures: ModuleFeatures = {
    creatable: true,
    editable: true,
    viewable: true,
    deletable: true,
    testable: true,
};

export const buildPageTemplate = (config: PluginConfig, module: ModuleConfig): string => {
    const builder = new CodeBuilder();
    const hasPagination = config.reactOptions.pagination;
    const paginationStyle = config.reactOptions.paginationStyle || 'simple';
    const needsTotalItems = hasPagination && (paginationStyle === 'v2');
    const useReactQuery = config.reactOptions.dataFetching === 'react-query';

    // Get features with defaults
    const features = module.features || defaultFeatures;
    const hasModal = features.creatable || features.editable || features.viewable;

    // Build ModalMode type dynamically
    const validModes: string[] = [];
    if (features.creatable) validModes.push("'create'");
    if (features.editable) validModes.push("'edit'");
    if (features.viewable) validModes.push("'view'");
    const modeType = validModes.join(' | ') || "'view'";
    const defaultMode = validModes[0] || "'view'";

    // 1. Imports
    if (useReactQuery) {
        builder.addImport(`import { useState } from 'react';`);
        builder.addImport(`import { useQueryClient, useMutation } from '@tanstack/react-query';`);
        builder.addImport(`import { use{{Module}}Query } from './use{{Module}}Query';`);
        builder.addImport(`import { {{module}}Api } from './api';`);
    } else {
        builder.addImport(`import { useState, useEffect, useCallback } from 'react';`);
        builder.addImport(`import { {{module}}Api } from './api';`);
    }

    // Conditional imports based on features
    if (features.creatable) {
        builder.addImport(`import { Button } from '@wordpress/components';`);
    }
    if (hasModal) {
        builder.addImport(`import { {{Module}}Modal } from './{{Module}}Modal';`);
    }

    builder.addImport(`import { {{Module}}Table } from './{{Module}}Table';`);
    builder.addImport(`import type { {{ModuleSingular}} } from './types';`);

    // Modal State Type (only if modal features are enabled)
    if (hasModal) {
        builder.addImport(`
type ModalState = {
    isOpen: boolean;
    mode: ${modeType};
    {{moduleSingular}}: {{ModuleSingular}} | null;
};`);
    }

    // 2. State & Hooks
    if (useReactQuery) {
        builder.addMethod(`    const queryClient = useQueryClient();`);
    }

    // Modal State
    if (hasModal) {
        builder.addMethod(`
    // Modal state
    const [modalState, setModalState] = useState<ModalState>({
        isOpen: false,
        mode: ${defaultMode},
        {{moduleSingular}}: null,
    });`);
    }

    // Query / Fetching
    if (useReactQuery) {
        builder.addState('searchQuery', `''`);
        builder.addState('sorting', `[{ id: 'id', desc: true }]`);
        builder.addState('filters', `{}`);

        if (hasPagination) {
            builder.addState('currentPage', 1);
            builder.addState('itemsPerPage', 10);
        }

        const pageParam = hasPagination ? 'currentPage' : '1';
        const perPageParam = hasPagination ? 'itemsPerPage' : '-1';

        builder.addMethod(`
    // Fetch {{module}} using React Query
    const { data, isLoading, isFetching, error } = use{{Module}}Query({
        page: ${pageParam},
        perPage: ${perPageParam},
        filters,
        searchQuery,
        sorting,
    });

    const {{module}} = data?.data || [];
    const totalPages = data?.pages || 1;
    ${needsTotalItems ? 'const totalItems = data?.total || 0;' : ''}
    `);

        // Mutations (conditional)
        if (features.creatable) {
            builder.addMethod(`
    const createMutation = useMutation({
        mutationFn: (data: Omit<{{ModuleSingular}}, 'id' | 'created' | 'modified' | 'status'>) =>
            {{module}}Api.create(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['{{module}}'] });
        },
        onError: (error) => {
            console.error('Failed to create {{moduleSingular}}:', error);
            alert('Failed to create {{moduleSingular}}');
        },
    });`);
        }

        if (features.editable) {
            builder.addMethod(`
    const updateMutation = useMutation({
        mutationFn: ({ id, data }: { id: string; data: Partial<{{ModuleSingular}}> }) =>
            {{module}}Api.update(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['{{module}}'] });
        },
        onError: (error) => {
            console.error('Failed to update {{moduleSingular}}:', error);
            alert('Failed to update {{moduleSingular}}');
        },
    });`);
        }

        if (features.deletable) {
            builder.addMethod(`
    const deleteMutation = useMutation({
        mutationFn: (id: string) => {{module}}Api.delete(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['{{module}}'] });
        },
        onError: (error) => {
            console.error('Failed to delete {{moduleSingular}}:', error);
            alert('Failed to delete {{moduleSingular}}');
        },
    });`);
        }

        if (features.testable) {
            builder.addMethod(`
    const testMutation = useMutation({
        mutationFn: (id: string) => {{module}}Api.test(id),
        onSuccess: (response) => {
            alert('Test successful!');
            queryClient.invalidateQueries({ queryKey: ['{{module}}'] });
        },
        onError: (error) => {
            console.error('Test failed:', error);
            alert('Test failed');
        },
    });`);
        }

        if (hasPagination) {
            builder.addMethod(`    const onPageChange = (page: number) => setCurrentPage(page);`);
        }

    } else {
        // Standard Fetch Logic (simplified, without modal mutations for now)
        const setterName = `set${module.name.charAt(0).toUpperCase() + module.name.slice(1)}`;
        builder.addState('{{module}}', '[]', `{{ModuleSingular}}[]`, setterName);
        builder.addState('isLoading', 'false', 'boolean');

        if (hasPagination) {
            builder.addState('currentPage', 1);
            builder.addState('totalPages', 1);
            if (needsTotalItems) {
                builder.addState('totalItems', 0);
            }
        }

        // Fetch Implementation
        if (hasPagination) {
            const totalItemsLogic = needsTotalItems ? `            setTotalItems(response.total || 0);` : '';
            builder.addMethod(`    const fetch{{Module}} = useCallback(async (page: number = 1) => {
        setIsLoading(true);
        try {
            const response = await {{module}}Api.getAll({ page });
            ${setterName}(response.data || []);
            setTotalPages(response.pages || 1);
            ${totalItemsLogic}
        } catch (error) {
            console.error('Error fetching {{module}}:', error);
        } finally {
            setIsLoading(false);
        }
    }, []);`);

            builder.addEffect(`    useEffect(() => {
        fetch{{Module}}(currentPage);
    }, [currentPage, fetch{{Module}}]);`);

            builder.addMethod(`    const onPageChange = (page: number) => setCurrentPage(page);`);
        } else {
            builder.addMethod(`    const fetch{{Module}} = useCallback(async () => {
        setIsLoading(true);
        try {
            const response = await {{module}}Api.getAll();
            ${setterName}(response.data || []);
        } catch (error) {
            console.error('Error fetching {{module}}:', error);
        } finally {
            setIsLoading(false);
        }
    }, []);`);

            builder.addEffect(`    useEffect(() => {
        fetch{{Module}}();
    }, [fetch{{Module}}]);`);
        }
    }

    // 3. Handlers (conditional)
    if (features.creatable) {
        builder.addMethod(`
    // Modal handlers
    const openCreateModal = () => {
        setModalState({ isOpen: true, mode: 'create', {{moduleSingular}}: null });
    };`);
    }

    if (features.viewable) {
        builder.addMethod(`
    const openViewModal = ({{moduleSingular}}: {{ModuleSingular}}) => {
        setModalState({ isOpen: true, mode: 'view', {{moduleSingular}} });
    };`);
    }

    if (features.editable) {
        builder.addMethod(`
    const openEditModal = ({{moduleSingular}}: {{ModuleSingular}}) => {
        setModalState({ isOpen: true, mode: 'edit', {{moduleSingular}} });
    };`);
    }

    if (hasModal) {
        builder.addMethod(`
    const closeModal = () => {
        setModalState({ isOpen: false, mode: ${defaultMode}, {{moduleSingular}}: null });
    };`);
    }

    // Action handlers (conditional)
    const handlers: string[] = [];

    if (useReactQuery) {
        if (features.creatable) {
            handlers.push(`
    const handleCreate = async (data: Partial<{{ModuleSingular}}>) => {
        await createMutation.mutateAsync(data as Omit<{{ModuleSingular}}, 'id' | 'created' | 'modified' | 'status'>);
    };`);
        }

        if (features.editable) {
            handlers.push(`
    const handleUpdate = async (data: Partial<{{ModuleSingular}}>) => {
        if (modalState.{{moduleSingular}}) {
            await updateMutation.mutateAsync({ id: modalState.{{moduleSingular}}.id as string, data });
        }
    };`);
        }

        if (features.deletable) {
            handlers.push(`
    const handleDelete = (id: string) => {
        if (!window.confirm('Are you sure you want to delete this {{moduleSingular}}?')) {
            return;
        }
        deleteMutation.mutate(id);
    };`);
        }

        if (features.testable) {
            handlers.push(`
    const handleTest = (id: string) => {
        testMutation.mutate(id);
    };`);
        }
    } else {
        // Standard Fetch placeholder handlers
        if (features.creatable) {
            handlers.push(`
    const handleCreate = async (data: Partial<{{ModuleSingular}}>) => {
        console.log('Create {{moduleSingular}}:', data);
        // Implement standard fetch create logic here
        closeModal();
    };`);
        }

        if (features.editable) {
            handlers.push(`
    const handleUpdate = async (data: Partial<{{ModuleSingular}}>) => {
        console.log('Update {{moduleSingular}}:', data);
        // Implement standard fetch update logic here
        closeModal();
    };`);
        }

        if (features.deletable) {
            handlers.push(`
    const handleDelete = (id: string) => {
        if (window.confirm('Are you sure you want to delete this {{moduleSingular}}?')) {
            console.log('Delete {{moduleSingular}}:', id);
        }
    };`);
        }
    }

    if (handlers.length > 0) {
        builder.addMethod(`
    // Action handlers
    ${handlers.join('\n')}`);
    }

    // 4. JSX
    let tableProps = '';
    const loadingPropName = 'refreshing';

    if (useReactQuery) {
        const loadingValue = 'isLoading || isFetching';
        if (hasPagination) {
            tableProps = `
                {{module}}={{{module}}}
                ${loadingPropName}={${loadingValue}}
                currentPage={currentPage}
                totalPages={totalPages}
                ${needsTotalItems ? 'totalItems={totalItems}' : ''}
                onPageChange={onPageChange}`;
        } else {
            tableProps = `
                {{module}}={{{module}}}
                ${loadingPropName}={${loadingValue}}`;
        }
    } else {
        const loadingValue = 'isLoading';
        tableProps = hasPagination ? `
                {{module}}={{{module}}}
                ${loadingPropName}={${loadingValue}}
                currentPage={currentPage}
                totalPages={totalPages}
                ${needsTotalItems ? 'totalItems={totalItems}' : ''}
                onPageChange={onPageChange}` : `{{module}}={{{module}}} ${loadingPropName}={${loadingValue}}`;
    }

    // Add action props to table based on features
    if (features.viewable) {
        tableProps += `\n                onView={openViewModal}`;
    }
    if (features.editable) {
        tableProps += `\n                onEdit={openEditModal}`;
    }
    if (features.deletable) {
        tableProps += `\n                onDelete={handleDelete}`;
    }

    // Build onSubmit prop for modal
    let modalOnSubmit = '';
    if (features.creatable && features.editable) {
        modalOnSubmit = `onSubmit={modalState.mode === 'create' ? handleCreate : handleUpdate}`;
    } else if (features.creatable) {
        modalOnSubmit = `onSubmit={handleCreate}`;
    } else if (features.editable) {
        modalOnSubmit = `onSubmit={handleUpdate}`;
    }

    const headerJSX = features.creatable ? `
            {/* Header with Create Button */}
            <div className="{{PLUGIN_SLUG}}-{{module}}-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h2>{{Module}}</h2>
                <Button variant="primary" onClick={openCreateModal}>
                    Create {{ModuleSingular}}
                </Button>
            </div>` : `
            {/* Header */}
            <div className="{{PLUGIN_SLUG}}-{{module}}-header" style={{ marginBottom: '1rem' }}>
                <h2>{{Module}}</h2>
            </div>`;

    const modalJSX = hasModal ? `

            {/* Modal */}
            {modalState.isOpen && (
                <{{Module}}Modal
                    mode={modalState.mode}
                    {{moduleSingular}}={modalState.{{moduleSingular}}}
                    onClose={closeModal}
                    ${modalOnSubmit}
                />
            )}` : '';

    builder.setJSX(`    return (
        <div className="{{PLUGIN_SLUG}}-{{module}}-page">
${headerJSX}

            <{{Module}}Table ${tableProps.trim()} />
${modalJSX}
        </div>
    );`);

    const content = builder.build('{{Module}}Page');
    return replacePlaceholders(content, config, module);
};
