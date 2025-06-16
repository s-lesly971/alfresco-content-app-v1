import { NgModule, CUSTOM_ELEMENTS_SCHEMA, NO_ERRORS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CustomContentNodeSelectorComponent } from './custom-content-node-selector.component';
import { CustomContentNodeDialogService } from './custom-content-node-dialog.service';
import { CustomDocumentListComponent } from './custom-document-list.component';
import { MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { TranslateModule } from '@ngx-translate/core';
import { 
  ContentNodeSelectorModule, 
  UploadModule, 
  DocumentListModule, 
  BreadcrumbModule
} from '@alfresco/adf-content-services';
import { 
  CoreModule, 
  ToolbarModule,
  DataTableModule,
  PaginationModule,
  InfoDrawerModule
} from '@alfresco/adf-core';
import { RouterModule } from '@angular/router';

@NgModule({
  declarations: [
    CustomContentNodeSelectorComponent,
    CustomDocumentListComponent
  ],
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatTabsModule,
    TranslateModule.forChild(),
    ContentNodeSelectorModule,
    CoreModule.forChild(),
    ToolbarModule,
    DocumentListModule,
    UploadModule,
    RouterModule,
    BreadcrumbModule,
    DataTableModule,
    PaginationModule,
    InfoDrawerModule
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA, NO_ERRORS_SCHEMA],
  providers: [
    CustomContentNodeDialogService
  ],
  exports: [
    CustomContentNodeSelectorComponent,
    CustomDocumentListComponent
  ]
})
export class CustomCopyDialogModule { }
