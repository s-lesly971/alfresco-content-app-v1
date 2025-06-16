import { ShareDataTableAdapter } from '@alfresco/adf-content-services';
import { DataColumn, DataRow, DataSorting } from '@alfresco/adf-core';
import { ThumbnailService } from '@alfresco/adf-core';
import { ContentService } from '@alfresco/adf-content-services';

/**
 * Adaptateur personnalisé pour gérer les icônes des raccourcis
 */
export class CustomShareDataTableAdapter extends ShareDataTableAdapter {
    constructor(
        thumbnailService: ThumbnailService,
        contentService: ContentService,
        schema: DataColumn[] = [],
        sorting?: DataSorting,
        sortingMode: string = 'client',
        allowDropFiles: boolean = false
    ) {
        super(thumbnailService, contentService, schema, sorting, sortingMode, allowDropFiles);
        console.log('=== CustomShareDataTableAdapter initialisé ===');
    }

    /**
     * Surcharge de getValue pour personnaliser les icônes des raccourcis
     */
    getValue(row: DataRow, col: DataColumn): any {
        // Appliquer notre logique uniquement pour la colonne des icônes
        if (col.key === '$thumbnail') {
            const node = row.node;
            
            if (node && node.entry) {
                console.log('Traitement du nœud:', node.entry.name, 
                           '- Type:', node.entry.nodeType, 
                           '- isFolder:', node.entry.isFolder);
                
                // Raccourcis de fichiers (app:filelink)
                if (node.entry.nodeType === 'app:filelink') {
                    console.log('Raccourci fichier (app:filelink) détecté:', node.entry.name);
                    return 'assets/images/ft_ic_filelink.svg';
                }
                
                // Raccourcis de dossiers (app:folderlink) - personnalisation optionnelle
                if (node.entry.nodeType === 'app:folderlink') {
                    console.log('Raccourci dossier (app:folderlink) détecté:', node.entry.name);
                    // Laisser la ligne suivante commentée pour utiliser l'icône native d'Alfresco
                    // return 'assets/images/ft_ic_folderlink.svg';
                }
                
                // Fichiers .url
                if (!node.entry.isFolder && node.entry.name && 
                    node.entry.name.toLowerCase().endsWith('.url')) {
                    console.log('Fichier .url détecté:', node.entry.name);
                    return 'assets/images/ft_ic_filelink.svg';
                }
                
                // Autres types de liens potentiels (basés sur des propriétés spécifiques)
                if (!node.entry.isFolder && node.entry.properties) {
                    // Vérifier s'il y a des propriétés qui indiquent un lien
                    if (node.entry.properties['cm:destination'] || 
                        node.entry.aspectNames?.includes('cm:linked')) {
                        console.log('Autre type de lien détecté:', node.entry.name);
                        return 'assets/images/ft_ic_filelink.svg';
                    }
                }
            }
        }
        
        // Pour tous les autres cas, déléguer à la méthode parente
        return super.getValue(row, col);
    }
}
